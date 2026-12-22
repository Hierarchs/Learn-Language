package com.josh.kotonoha;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/** "Sign in with ChatGPT" (plan usage) plus Responses API calls. Plain Java, so it can be tested off-device. */
public class ChatGpt {
    public interface Store { String get(String key); void put(String key, String value); }
    public interface Browser { void open(String url); }

    public static class ApiError extends Exception {
        public final String code;
        public ApiError(String code, String message) { super(message); this.code = code; }
    }

    private static final String SCOPES = "openid profile email offline_access resource.invoke chatgpt.tokens.use.direct";
    private static final String PLAN_SCOPE = "chatgpt.tokens.use.direct";
    private static final String B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

    private final Store store;
    private final String authBase, apiBase;
    private final SecureRandom random = new SecureRandom();
    private volatile ServerSocket listener;
    private volatile String awaiting;
    private volatile Map<String, String> pasted;

    public ChatGpt(Store store) { this(store, "https://auth.openai.com", "https://api.openai.com/v1"); }
    public ChatGpt(Store store, String authBase, String apiBase) {
        this.store = store; this.authBase = authBase; this.apiBase = apiBase;
    }

    public boolean connected() { return has(store.get("refresh")) || has(store.get("access")); }
    public String email() { String e = store.get("email"); return e == null ? "" : e; }
    public void signOut() { for (String k : new String[]{"access", "refresh", "idtoken", "email", "expires"}) store.put(k, null); }
    public void cancelSignIn() { ServerSocket s = listener; if (s != null) try { s.close(); } catch (IOException ignored) { } }

    /** Finish by hand when the browser could not reach the game: takes the address it got stuck on. */
    public boolean finishSignIn(String address) {
        ServerSocket server = listener;
        String state = awaiting;
        int at = address == null ? -1 : address.indexOf('?');
        if (server == null || state == null || at < 0) return false;
        try {
            Map<String, String> q = parse(address.substring(at + 1).trim().split("#")[0]);
            if (!state.equals(q.get("state")) || !(q.containsKey("code") || q.containsKey("error"))) return false;
            pasted = q;
            server.close();
            return true;
        } catch (IOException | IllegalArgumentException e) { return false; }
    }

    // ---------- sign in ----------

    public void signIn(Browser browser, int timeoutMs) throws Exception {
        cancelSignIn();
        String host = store.get("host");
        if (!has(host)) { host = "urn:uuid:" + UUID.randomUUID(); store.put("host", host); }
        String state = token(24), nonce = token(24), verifier = token(48);
        String saved = store.get("client");
        boolean fresh = !has(saved);

        ServerSocket server = new ServerSocket(0, 8, InetAddress.getByName("127.0.0.1"));
        pasted = null;
        awaiting = state;
        listener = server;
        Map<String, String> cb;
        String redirect = "http://127.0.0.1:" + server.getLocalPort() + "/auth/callback";
        try {
            Map<String, String> q = new LinkedHashMap<String, String>();
            q.put("client_id", fresh ? "dynamic_agent_client" : saved);
            if (fresh) q.put("agent_name_hint", "Kotonoha");
            q.put("ext_agent_host_id", host);
            if (!fresh && has(store.get("idtoken"))) q.put("id_token_hint", store.get("idtoken"));
            q.put("response_type", "code");
            q.put("redirect_uri", redirect);
            q.put("scope", SCOPES);
            q.put("resource", "https://api.openai.com/v1");
            q.put("state", state);
            q.put("nonce", nonce);
            q.put("code_challenge_method", "S256");
            q.put("code_challenge", b64(MessageDigest.getInstance("SHA-256").digest(verifier.getBytes("US-ASCII"))));
            browser.open(authBase + "/api/accounts/authorize?" + form(q));
            cb = waitForCallback(server, state, timeoutMs);
        } finally {
            listener = null;
            awaiting = null;
            try { server.close(); } catch (IOException ignored) { }
        }

        if (cb.containsKey("error")) {
            if ("access_denied".equals(cb.get("error"))) throw new ApiError("access_denied", "Sign-in was cancelled or not allowed.");
            throw new ApiError(cb.get("error"), "ChatGPT sign-in failed: " + cb.get("error") + " " + nz(cb.get("error_description")));
        }
        String issued = cb.get("client_id");
        if (fresh) {
            if (!has(issued)) throw new ApiError("no_client", "ChatGPT did not finish registering the app.");
            saved = issued;
            store.put("client", saved);
        } else if (has(issued) && !issued.equals(saved)) {
            throw new ApiError("client_mismatch", "ChatGPT returned a different app registration. Try again.");
        }

        Map<String, String> f = new LinkedHashMap<String, String>();
        f.put("grant_type", "authorization_code");
        f.put("client_id", saved);
        f.put("code", nz(cb.get("code")));
        f.put("code_verifier", verifier);
        f.put("redirect_uri", redirect);
        f.put("resource", "https://api.openai.com/v1");
        JSONObject t = tokenCall(f);

        // The ID token arrives straight from OpenAI over HTTPS; check who issued it, who it is for, and that it is ours.
        String idt = t.optString("id_token");
        String[] parts = idt.split("\\.");
        if (parts.length != 3) throw new ApiError("invalid_id_token", "ChatGPT sent an invalid identity.");
        JSONObject claims = new JSONObject(new String(unb64(parts[1]), "UTF-8"));
        Object aud = claims.opt("aud");
        boolean audOk = saved.equals(aud) || (aud instanceof JSONArray && aud.toString().contains("\"" + saved + "\""));
        if (!authBase.equals(claims.optString("iss")) || !audOk || !nonce.equals(claims.optString("nonce"))
                || claims.optLong("exp") * 1000 < System.currentTimeMillis())
            throw new ApiError("invalid_id_token", "ChatGPT's identity check did not match. Try again.");
        String scope = " " + t.optString("scope", nz(cb.get("scope"))).replace('+', ' ') + " ";
        if (!scope.contains(" " + PLAN_SCOPE + " "))
            throw new ApiError("no_plan_scope", "You signed in, but \"Use your ChatGPT plan\" was not allowed. Connect again and allow it.");
        store.put("idtoken", idt);
        store.put("email", claims.optString("email"));
        saveTokens(t);
    }

    private Map<String, String> waitForCallback(ServerSocket server, String state, int timeoutMs) throws Exception {
        long end = System.currentTimeMillis() + timeoutMs;
        while (true) {
            int left = (int) (end - System.currentTimeMillis());
            if (left <= 0) throw new ApiError("timeout", "Sign-in took too long. Try again.");
            server.setSoTimeout(left);
            Socket s;
            try { s = server.accept(); }
            catch (SocketTimeoutException e) { continue; }
            catch (IOException e) {
                if (pasted != null) return pasted;
                throw new ApiError("cancelled", "Sign-in was cancelled.");
            }
            try {
                s.setSoTimeout(5000);
                BufferedReader r = new BufferedReader(new InputStreamReader(s.getInputStream(), "US-ASCII"));
                String line = r.readLine();
                String h; while ((h = r.readLine()) != null && h.length() > 0) { /* skip headers */ }
                String[] p = line == null ? new String[0] : line.split(" ");
                if (p.length < 2 || !p[0].equals("GET") || !p[1].startsWith("/auth/callback?")) { reply(s, 404, "Not found"); continue; }
                Map<String, String> q = parse(p[1].substring(p[1].indexOf('?') + 1));
                if (!state.equals(q.get("state"))) { reply(s, 400, "This sign-in link is out of date."); continue; }
                boolean ok = !q.containsKey("error");
                reply(s, 200, ok ? "The bond is made." : "Sign-in was not completed.");
                return q;
            } catch (IOException ignored) {
                // Browsers open spare connections that never send anything. Keep waiting.
            } finally {
                try { s.close(); } catch (IOException ignored) { }
            }
        }
    }

    private static void reply(Socket s, int status, String msg) throws IOException {
        String html = "<!doctype html><meta name=viewport content='width=device-width'><title>Kotonoha</title>"
                + "<body style='background:#20375c;color:#f4f1e8;font:18px sans-serif;text-align:center;padding:80px 24px'>"
                + "<h2>" + msg + "</h2><p><a style='display:inline-block;background:#ef8a4c;color:#1b2136;padding:16px 28px;"
                + "border-radius:10px;text-decoration:none;font-weight:bold' href='kotonoha://back'>Return to the village</a></p></body>";
        byte[] b = html.getBytes("UTF-8");
        OutputStream o = s.getOutputStream();
        o.write(("HTTP/1.1 " + status + " OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: " + b.length
                + "\r\nConnection: close\r\n\r\n").getBytes("US-ASCII"));
        o.write(b); o.flush();
    }

    // ---------- tokens ----------

    private JSONObject tokenCall(Map<String, String> fields) throws Exception {
        HttpURLConnection c = open(authBase + "/api/accounts/oauth/token", "POST");
        c.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
        write(c, form(fields));
        int code = c.getResponseCode();
        String body = read(code < 400 ? c.getInputStream() : c.getErrorStream());
        if (code >= 400) throw parseError(code, body);
        return new JSONObject(body);
    }

    private void saveTokens(JSONObject t) {
        store.put("access", t.optString("access_token"));
        if (has(t.optString("refresh_token"))) store.put("refresh", t.optString("refresh_token"));
        store.put("expires", String.valueOf(System.currentTimeMillis() + t.optLong("expires_in", 3600) * 1000));
    }

    private synchronized String access(boolean force) throws Exception {
        String a = store.get("access"), e = store.get("expires");
        long exp = has(e) ? Long.parseLong(e) : 0;
        if (!force && has(a) && exp - 60000 > System.currentTimeMillis()) return a;
        String r = store.get("refresh");
        if (!has(r)) throw new ApiError("signed_out", "Connect your ChatGPT account first.");
        Map<String, String> f = new LinkedHashMap<String, String>();
        f.put("grant_type", "refresh_token");
        f.put("client_id", nz(store.get("client")));
        f.put("refresh_token", r);
        f.put("resource", "https://api.openai.com/v1");
        try { saveTokens(tokenCall(f)); }
        catch (ApiError x) {
            if (x.code.matches("invalid_grant|invalid_refresh_token|token_expired|refresh_token_expired|refresh_token_invalidated|refresh_token_reused")) {
                store.put("access", null); store.put("refresh", null);
                throw new ApiError("signed_out", "Your ChatGPT sign-in expired. Connect again.");
            }
            throw x;
        }
        return store.get("access");
    }

    // ---------- API ----------

    /** Returns [{slug,name}] for the signed-in account. */
    public String models() throws Exception {
        HttpURLConnection c = authed("/models", "GET", null);
        JSONObject o = new JSONObject(read(c.getInputStream()));
        JSONArray in = o.optJSONArray("models"), out = new JSONArray();
        if (in != null) for (int i = 0; i < in.length(); i++) {
            JSONObject m = in.getJSONObject(i);
            if ("list".equals(m.optString("visibility")))
                out.put(new JSONObject().put("slug", m.optString("slug")).put("name", m.optString("display_name", m.optString("slug"))));
        }
        return out.toString();
    }

    public String chat(String model, String instructions, String inputJson) throws Exception {
        JSONObject b = new JSONObject();
        b.put("model", model);
        b.put("instructions", instructions);
        b.put("input", new JSONArray(inputJson));
        b.put("store", false);
        b.put("stream", true);
        HttpURLConnection c = authed("/responses", "POST", b.toString());
        BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
        StringBuilder text = new StringBuilder();
        try {
            String line;
            while ((line = r.readLine()) != null) {
                if (!line.startsWith("data:")) continue;
                String d = line.substring(5).trim();
                if (d.length() == 0 || d.equals("[DONE]")) continue;
                JSONObject ev = new JSONObject(d);
                String type = ev.optString("type");
                if (type.equals("response.output_text.delta")) text.append(ev.optString("delta"));
                else if (type.equals("response.completed")) return text.toString();
                else if (type.equals("response.failed") || type.equals("response.incomplete") || type.equals("error")) {
                    JSONObject src = ev.optJSONObject("response");
                    JSONObject err = (src == null ? ev : src).optJSONObject("error");
                    if (err == null) err = ev;
                    throw friendly(err.optString("code", type), err.optString("message", "The reply was cut off."), 0);
                }
            }
        } finally { r.close(); }
        throw new ApiError("cut_off", "The reply was cut off. Try again.");
    }

    private HttpURLConnection authed(String path, String method, String body) throws Exception {
        for (int attempt = 0; ; attempt++) {
            HttpURLConnection c = open(apiBase + path, method);
            c.setRequestProperty("Authorization", "Bearer " + access(attempt > 0));
            if (body != null) { c.setRequestProperty("Content-Type", "application/json"); write(c, body); }
            int code = c.getResponseCode();
            if (code < 400) return c;
            String err = read(c.getErrorStream());
            if (code == 401 && attempt == 0) continue;
            throw parseError(code, err);
        }
    }

    // ---------- helpers ----------

    private static ApiError parseError(int status, String body) {
        String code = "http_" + status, msg = "";
        try {
            JSONObject o = new JSONObject(body);
            Object e = o.opt("error");
            if (e instanceof JSONObject) { code = ((JSONObject) e).optString("code", code); msg = ((JSONObject) e).optString("message"); }
            else if (e instanceof String) { code = (String) e; msg = o.optString("error_description"); }
            else msg = o.optString("detail");
        } catch (Exception ignored) { }
        return friendly(code, msg, status);
    }

    private static ApiError friendly(String code, String msg, int status) {
        if (code.equals("subscription_sharing_usage_limit_exceeded"))
            return new ApiError(code, "You've used up your ChatGPT plan's allowance for now. See ChatGPT settings, Usage. Lessons and battles still work.");
        if (code.equals("subscription_sharing_user_not_eligible"))
            return new ApiError(code, "ChatGPT says this account can't share its plan with apps.");
        if (status == 503) return new ApiError(code, "ChatGPT is busy right now. Try again in a minute.");
        return new ApiError(code, (has(msg) ? msg : "ChatGPT returned an error.") + " [" + code + (status > 0 ? ", " + status : "") + "]");
    }

    private static HttpURLConnection open(String url, String method) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setRequestMethod(method);
        c.setConnectTimeout(20000);
        c.setReadTimeout(120000);
        return c;
    }
    private static void write(HttpURLConnection c, String body) throws IOException {
        c.setDoOutput(true);
        OutputStream o = c.getOutputStream();
        o.write(body.getBytes("UTF-8")); o.close();
    }
    private static String read(InputStream in) throws IOException {
        if (in == null) return "";
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[8192]; int n;
        while ((n = in.read(b)) > 0) o.write(b, 0, n);
        in.close();
        return o.toString("UTF-8");
    }
    private static String form(Map<String, String> m) throws IOException {
        StringBuilder s = new StringBuilder();
        for (Map.Entry<String, String> e : m.entrySet()) {
            if (s.length() > 0) s.append('&');
            s.append(URLEncoder.encode(e.getKey(), "UTF-8")).append('=').append(URLEncoder.encode(e.getValue(), "UTF-8").replace("+", "%20"));
        }
        return s.toString();
    }
    private static Map<String, String> parse(String q) throws IOException {
        Map<String, String> m = new HashMap<String, String>();
        for (String p : q.split("&")) {
            int i = p.indexOf('=');
            if (i > 0) m.put(URLDecoder.decode(p.substring(0, i), "UTF-8"), URLDecoder.decode(p.substring(i + 1), "UTF-8"));
        }
        return m;
    }
    private String token(int bytes) { byte[] b = new byte[bytes]; random.nextBytes(b); return b64(b); }
    static String b64(byte[] d) {
        StringBuilder s = new StringBuilder();
        int buf = 0, bits = 0;
        for (byte x : d) { buf = (buf << 8) | (x & 255); bits += 8; while (bits >= 6) { bits -= 6; s.append(B64.charAt((buf >> bits) & 63)); } }
        if (bits > 0) s.append(B64.charAt((buf << (6 - bits)) & 63));
        return s.toString();
    }
    static byte[] unb64(String t) {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        int buf = 0, bits = 0;
        for (char ch : t.toCharArray()) {
            int v = B64.indexOf(ch); if (v < 0) continue;
            buf = (buf << 6) | v; bits += 6;
            if (bits >= 8) { bits -= 8; o.write((buf >> bits) & 255); }
        }
        return o.toByteArray();
    }
    private static boolean has(String s) { return s != null && s.length() > 0; }
    private static String nz(String s) { return s == null ? "" : s; }
}
