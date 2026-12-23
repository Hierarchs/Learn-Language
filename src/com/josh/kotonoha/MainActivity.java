package com.josh.kotonoha;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

import java.util.ArrayList;
import java.util.Locale;

public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private boolean ttsChecked, ttsReady, voiceMissing;
    private int voiceRound;
    private String waitingText;
    private float waitingRate;
    private SpeechRecognizer ear;
    private boolean listenRequested, requestingMic, resumed, signingIn, destroyed;
    private BackNavigation back;
    private SharedPreferences save, secret;
    private ChatGpt gpt;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        save = getSharedPreferences("save", MODE_PRIVATE);
        secret = getSharedPreferences("chatgpt", MODE_PRIVATE);
        gpt = new ChatGpt(new ChatGpt.Store() {
            public String get(String k) { return secret.getString(k, null); }
            public void put(String k, String v) {
                if (v == null) secret.edit().remove(k).commit(); else secret.edit().putString(k, v).commit();
            }
        });
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        web = new WebView(this);
        web.setBackgroundColor(0xFF20375C);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith("file:///android_asset/")) return false;
                // The game keeps its Native bridge. Open only the repository externally.
                String repo = "https://github.com/Hierarchs/Learn-Language";
                if (request.isForMainFrame() && request.hasGesture()
                        && (repo.equals(url) || (repo + "#readme").equals(url))) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
                    } catch (android.content.ActivityNotFoundException e) {
                        Toast.makeText(MainActivity.this, "Open github.com/Hierarchs/Learn-Language in a browser.",
                                Toast.LENGTH_LONG).show();
                    }
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        if (Build.VERSION.SDK_INT >= 33) back = new BackNavigation(this);
        if (Build.VERSION.SDK_INT >= 35) installEdgeLayout();
        else setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        startVoice();
    }

    // ---------- voice ----------

    // The phone's voice takes a moment to start. Hold the latest line until it is ready
    // instead of dropping it, and start over after the player installs a Japanese voice.
    private void startVoice() {
        final int round = ++voiceRound;
        ttsChecked = false;
        ttsReady = false;
        if (tts != null) tts.shutdown();
        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            public void onInit(int status) {
                if (destroyed || round != voiceRound) return;
                if (status == TextToSpeech.SUCCESS) {
                    int r = tts.setLanguage(Locale.JAPAN);
                    ttsReady = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED;
                }
                ttsChecked = true;
                if (ttsReady && voiceMissing) {
                    voiceMissing = false;
                    emit("voiceReady", obj());
                }
                String line = waitingText;
                waitingText = null;
                if (line != null) sayLine(line, waitingRate);
            }
        });
    }

    private void sayLine(String text, float rate) {
        if (!resumed || destroyed) return;
        if (!ttsChecked) { waitingText = text; waitingRate = rate; return; }
        if (!ttsReady) { voiceMissing = true; emit("noVoice", obj()); return; }
        tts.setSpeechRate(rate);
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "k");
    }

    private void hushVoice() {
        waitingText = null;
        if (tts != null) tts.stop();
    }

    // Apply the combined keyboard, cutout and system bar insets once.
    // The WebView fills the remaining usable area on Android 15 and later.
    private void installEdgeLayout() {
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xFF20375C);
        frame.addView(web);
        frame.setOnApplyWindowInsetsListener((view, windowInsets) -> {
            Insets safe = windowInsets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(frame);
        frame.requestApplyInsets();
    }

    // Only intercept Back on nested game screens. At the village and the
    // intro Android owns the gesture, including predictive back-to-home.
    private static final class BackNavigation {
        private final OnBackInvokedDispatcher dispatcher;
        private final OnBackInvokedCallback callback;
        private boolean enabled;
        BackNavigation(MainActivity activity) {
            dispatcher = activity.getOnBackInvokedDispatcher();
            callback = activity::navigateBack;
        }
        void enable(boolean value) {
            if (enabled == value) return;
            if (value) dispatcher.registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, callback);
            else dispatcher.unregisterOnBackInvokedCallback(callback);
            enabled = value;
        }
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); }

    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        web.evaluateJavascript("window.gameAudioPaused && window.gameAudioPaused(false)", null);
        if (ttsChecked && !ttsReady) startVoice();
        if (listenRequested && !requestingMic) startEar();
    }

    @Override protected void onPause() {
        resumed = false;
        web.evaluateJavascript("window.gameAudioPaused && window.gameAudioPaused(true)", null);
        hushVoice();
        if (listenRequested && !requestingMic) {
            cancelEar();
            emit("heardError", obj("message", "Listening paused. Tap to try again."));
        }
        super.onPause();
    }

    private void cancelEar() {
        listenRequested = false;
        if (ear != null) {
            ear.cancel();
            ear.destroy();
            ear = null;
        }
    }

    @Override protected void onDestroy() {
        destroyed = true;
        if (back != null) back.enable(false);
        cancelEar();
        if (tts != null) tts.shutdown();
        gpt.cancelSignIn();
        SignInService.stop(this);
        if (web.getParent() instanceof ViewGroup) ((ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }

    @Override public void onBackPressed() { navigateBack(); } // Android 8–12

    private void navigateBack() {
        if (destroyed) return;
        web.evaluateJavascript("window.goBack&&window.goBack()", new ValueCallback<String>() {
            public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
        });
    }

    private void emit(final String event, final JSONObject data) {
        runOnUiThread(new Runnable() { public void run() {
            if (destroyed) return;
            web.evaluateJavascript("window.onNative(" + JSONObject.quote(event) + "," + data + ")", null);
        } });
    }
    private static JSONObject obj(Object... kv) {
        JSONObject o = new JSONObject();
        try { for (int i = 0; i < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]); } catch (Exception ignored) { }
        return o;
    }

    // ---------- backup ----------

    private static final int SAVE_BACKUP = 21, OPEN_BACKUP = 22, MAX_BACKUP = 1 << 20;

    // The phone's own file picker chooses the place, so no storage permission is needed.
    private void pickFile(Intent intent, int request, String event) {
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        try { startActivityForResult(intent, request); }
        catch (android.content.ActivityNotFoundException e) {
            emit(event, obj("ok", false, "message", "This phone has no file picker."));
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != SAVE_BACKUP && request != OPEN_BACKUP) return;
        if (result != RESULT_OK || data == null || data.getData() == null) return;
        final Uri file = data.getData();
        final boolean saving = request == SAVE_BACKUP;
        new Thread(new Runnable() { public void run() {
            try {
                if (saving) {
                    // Game progress only. The ChatGPT sign-in is stored separately and never leaves the phone.
                    byte[] bytes = save.getString("game", "").getBytes("UTF-8");
                    try (OutputStream out = getContentResolver().openOutputStream(file, "wt")) {
                        if (out == null) throw new IOException("no file");
                        out.write(bytes);
                    }
                    emit("exported", obj("ok", true));
                } else {
                    ByteArrayOutputStream all = new ByteArrayOutputStream();
                    try (InputStream in = getContentResolver().openInputStream(file)) {
                        if (in == null) throw new IOException("no file");
                        byte[] part = new byte[8192];
                        for (int n; (n = in.read(part)) > 0; ) {
                            all.write(part, 0, n);
                            if (all.size() > MAX_BACKUP) throw new IOException("too big");
                        }
                    }
                    emit("imported", obj("ok", true, "text", all.toString("UTF-8")));
                }
            } catch (Exception e) {
                emit(saving ? "exported" : "imported", obj("ok", false, "message",
                        saving ? "The backup couldn't be saved there. Try another folder." : "That file couldn't be read."));
            }
        } }, "Kotonoha backup").start();
    }

    // ---------- microphone ----------

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] g) {
        if (code != 7) return;
        requestingMic = false;
        if (!listenRequested || destroyed) return;
        if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED) {
            if (resumed) startEar();
        } else {
            listenRequested = false;
            emit("heardError", obj("message", "Allow microphone access in Settings or type instead."));
        }
    }

    private void startEar() {
        if (!resumed || destroyed || requestingMic) return;
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestingMic = true;
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 7);
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            listenRequested = false;
            emit("heardError", obj("message", "This phone has no speech recognition. Install or update the Google app, or type instead."));
            return;
        }
        hushVoice();
        if (ear != null) ear.destroy();
        final SpeechRecognizer session = SpeechRecognizer.createSpeechRecognizer(this);
        ear = session;
        ear.setRecognitionListener(new RecognitionListener() {
            private boolean active() { return ear == session && listenRequested && resumed; }
            public void onReadyForSpeech(Bundle b) { if (active()) emit("earOpen", obj()); }
            public void onBeginningOfSpeech() { }
            public void onRmsChanged(float v) { }
            public void onBufferReceived(byte[] b) { }
            public void onEndOfSpeech() { if (active()) emit("earClosed", obj()); }
            public void onError(int e) {
                if (!active()) return;
                listenRequested = false;
                String m = "Something went wrong with the microphone (code " + e + "). Try again or type instead.";
                if (e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) m = "I couldn't hear any words. Tap and try again.";
                if (e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) m = "Listening needs an internet connection. Type instead for now.";
                if (e == 12 || e == 13) m = "Your phone needs Japanese speech. Open the Google app's voice settings and add Japanese, or type instead.";
                emit("heardError", obj("message", m));
            }
            public void onResults(Bundle b) {
                if (!active()) return;
                listenRequested = false;
                ArrayList<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                emit("heard", obj("results", new JSONArray(l == null ? new ArrayList<String>() : l)));
            }
            public void onPartialResults(Bundle b) {
                if (!active()) return;
                ArrayList<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (l != null && l.size() > 0) emit("hearing", obj("text", l.get(0)));
            }
            public void onEvent(int t, Bundle b) { }
        });
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ja-JP");
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "ja-JP");
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 10);
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        ear.startListening(i);
    }

    // ---------- what the game can call ----------

    public class Bridge {
        @JavascriptInterface public void setCanGoBack(final boolean canGoBack) {
            runOnUiThread(() -> { if (!destroyed && back != null) back.enable(canGoBack); });
        }

        @JavascriptInterface public String appVersion() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; }
            catch (PackageManager.NameNotFoundException e) { return ""; }
        }

        @JavascriptInterface public String load() { return save.getString("game", ""); }
        @JavascriptInterface public void save(String json) { save.edit().putString("game", json).apply(); }

        @JavascriptInterface public void exportSave(final String name) {
            runOnUiThread(new Runnable() { public void run() {
                pickFile(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json")
                        .putExtra(Intent.EXTRA_TITLE, name), SAVE_BACKUP, "exported");
            } });
        }
        @JavascriptInterface public void importSave() {
            runOnUiThread(new Runnable() { public void run() {
                // Some file apps don't label .json files, so allow any type and check the contents.
                pickFile(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"), OPEN_BACKUP, "imported");
            } });
        }

        @JavascriptInterface public void speak(final String text, final float rate) {
            runOnUiThread(() -> sayLine(text, rate));
        }
        @JavascriptInterface public void stopSpeaking() {
            runOnUiThread(MainActivity.this::hushVoice);
        }
        @JavascriptInterface public void installVoice() {
            runOnUiThread(new Runnable() { public void run() {
                try { startActivity(new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA)); } catch (Exception ignored) { }
            } });
        }
        @JavascriptInterface public void listen() {
            runOnUiThread(() -> {
                if (!resumed || destroyed) {
                    emit("heardError", obj("message", "Return to the game and tap the microphone again."));
                    return;
                }
                listenRequested = true;
                startEar();
            });
        }
        @JavascriptInterface public void stopListening() {
            runOnUiThread(new Runnable() { public void run() { if (ear != null) ear.stopListening(); } });
        }
        @JavascriptInterface public void cancelListening() {
            runOnUiThread(MainActivity.this::cancelEar);
        }

        @JavascriptInterface public String account() { return obj("connected", gpt.connected(), "email", gpt.email()).toString(); }
        @JavascriptInterface public void signOut() { gpt.signOut(); }
        @JavascriptInterface public void signIn() { runOnUiThread(MainActivity.this::beginSignIn); }
        @JavascriptInterface public void cancelSignIn() { gpt.cancelSignIn(); }
        @JavascriptInterface public boolean finishSignIn(String address) { return gpt.finishSignIn(address); }
        @JavascriptInterface public void models() {
            new Thread() { public void run() {
                try { emit("models", obj("list", new JSONArray(gpt.models()))); }
                catch (Exception e) { emit("models", obj("message", say(e))); }
            } }.start();
        }
        @JavascriptInterface public void chat(final int id, final String model, final String instructions, final String input) {
            new Thread() { public void run() {
                try { emit("chat", obj("id", id, "text", gpt.chat(model, instructions, input))); }
                catch (Exception e) { emit("chat", obj("id", id, "message", say(e), "connected", gpt.connected())); }
            } }.start();
        }
    }

    private void beginSignIn() {
        if (destroyed || signingIn) return;
        if (!resumed) {
            emit("signedIn", obj("ok", false, "message", "Return to the game and try again."));
            return;
        }
        signingIn = true;
        SignInService.start(this);
        new Thread(() -> {
            try {
                gpt.signIn(url -> runOnUiThread(() -> {
                    if (destroyed || !resumed) { gpt.cancelSignIn(); return; }
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
                    catch (RuntimeException e) { gpt.cancelSignIn(); }
                }), SignInService.WAIT_MS);
                emit("signedIn", obj("ok", true));
            } catch (Exception e) {
                emit("signedIn", obj("ok", false, "message", say(e)));
            } finally {
                runOnUiThread(() -> {
                    signingIn = false;
                    if (!destroyed) SignInService.stop(this);
                });
            }
        }, "Kotonoha sign-in").start();
    }

    private static String say(Exception e) {
        if (e instanceof ChatGpt.ApiError) return e.getMessage();
        if (e instanceof java.io.IOException) return "Couldn't reach ChatGPT. Check your internet connection.";
        return "Something went wrong: " + e;
    }
}
