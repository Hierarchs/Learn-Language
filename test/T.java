import com.josh.kotonoha.ChatGpt; import java.util.*; import java.net.*;
public class T { public static void main(String[] a) throws Exception {
 final Map<String,String> m=new HashMap<>();
 ChatGpt g=new ChatGpt(new ChatGpt.Store(){public String get(String k){return m.get(k);}public void put(String k,String v){m.put(k,v);}},"http://127.0.0.1:8791","http://127.0.0.1:8791/v1");
 ChatGpt.Browser b=u->new Thread(()->{try{new URL(u).openStream().read();}catch(Exception e){System.out.println("browser "+e);}}).start();
 g.signIn(b,5000); System.out.println(g.connected()+" "+g.email()+" "+g.models());
 System.out.println(g.chat("big","i","[{\"role\":\"user\",\"content\":\"hi\"}]"));
 m.put("expires","0"); System.out.println("after expiry "+g.chat("big","i","[]"));
 m.put("access","stale"); System.out.println("after 401 "+g.chat("big","i","[]"));
 for(String x:new String[]{"limit","cut"}) try{g.chat(x,"i","[]");}catch(ChatGpt.ApiError e){System.out.println(e.code+": "+e.getMessage());}
 m.put("refresh","bad");m.put("expires","0"); try{g.chat("big","i","[]");}catch(ChatGpt.ApiError e){System.out.println(e.code+" "+g.connected());}
 g.signIn(b,5000); System.out.println("again "+g.connected());
 // The browser can't reach the game, so the player pastes the address instead.
 for (final boolean good : new boolean[]{true, false}) {
  final ChatGpt.Browser stuck = u -> new Thread(() -> { try {
   String q = u.substring(u.indexOf('?')+1), state = "", back = "";
   for (String p : q.split("&")) { if (p.startsWith("state=")) state = p.substring(6); if (p.startsWith("redirect_uri=")) back = URLDecoder.decode(p.substring(13), "UTF-8"); }
   new URL("http://127.0.0.1:8791/note?" + q).openStream().read();
   System.out.println("paste rejects " + g.finishSignIn(null) + g.finishSignIn("hello") + g.finishSignIn("http://x/?state=old&code=C") + g.finishSignIn("http://x/?%zz=1&state=" + state) + g.finishSignIn(back + "?state=" + state));
   if (good) System.out.println("paste accepts " + g.finishSignIn("  " + back + "?code=C&state=" + state + "&scope=" + URLEncoder.encode("openid chatgpt.tokens.use.direct", "UTF-8") + " "));
   else g.cancelSignIn();
  } catch (Exception e) { System.out.println("stuck " + e); } }).start();
  g.signOut();
  try { g.signIn(stuck, 5000); System.out.println("pasted sign-in " + g.connected()); } catch (ChatGpt.ApiError e) { System.out.println(e.code + " " + g.connected()); }
 }
 System.out.println("after the wait " + g.finishSignIn("http://x/?code=C&state=x"));
 try{g.signIn(u->{},800);}catch(ChatGpt.ApiError e){System.out.println(e.code);}
}}
