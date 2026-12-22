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
 try{g.signIn(u->{},800);}catch(ChatGpt.ApiError e){System.out.println(e.code);}
}}
