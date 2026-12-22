package com.josh.kotonoha;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Locale;

public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private boolean ttsReady;
    private SpeechRecognizer ear;
    private boolean listenRequested;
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
        web.getSettings().setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return !url.startsWith("file:///android_asset/"); }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            public void onInit(int status) {
                if (status != TextToSpeech.SUCCESS) return;
                int r = tts.setLanguage(Locale.JAPAN);
                ttsReady = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED;
            }
        });
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); }

    @Override protected void onPause() { super.onPause(); if (ear != null) ear.cancel(); if (tts != null) tts.stop(); }

    @Override protected void onDestroy() {
        if (ear != null) ear.destroy();
        if (tts != null) tts.shutdown();
        gpt.cancelSignIn();
        SignInService.stop(this);
        web.destroy();
        super.onDestroy();
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.goBack&&window.goBack()", new ValueCallback<String>() {
            public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
        });
    }

    private void emit(final String event, final JSONObject data) {
        runOnUiThread(new Runnable() { public void run() {
            web.evaluateJavascript("window.onNative(" + JSONObject.quote(event) + "," + data + ")", null);
        } });
    }
    private static JSONObject obj(Object... kv) {
        JSONObject o = new JSONObject();
        try { for (int i = 0; i < kv.length; i += 2) o.put((String) kv[i], kv[i + 1]); } catch (Exception ignored) { }
        return o;
    }

    // ---------- microphone ----------

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] g) {
        if (code != 7 || !listenRequested) return;
        if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED) startEar();
        else emit("heardError", obj("message", "Kotonoha needs the microphone to hear you. You can allow it in your phone's app settings, or type instead."));
    }

    private void startEar() {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 7);
            return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) {
            emit("heardError", obj("message", "This phone has no speech recognition. Install or update the Google app, or type instead."));
            return;
        }
        tts.stop();
        if (ear != null) ear.destroy();
        ear = SpeechRecognizer.createSpeechRecognizer(this);
        ear.setRecognitionListener(new RecognitionListener() {
            public void onReadyForSpeech(Bundle b) { emit("earOpen", obj()); }
            public void onBeginningOfSpeech() { }
            public void onRmsChanged(float v) { }
            public void onBufferReceived(byte[] b) { }
            public void onEndOfSpeech() { emit("earClosed", obj()); }
            public void onError(int e) {
                String m = "Something went wrong with the microphone (code " + e + "). Try again or type instead.";
                if (e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) m = "I couldn't hear any words. Tap and try again.";
                if (e == SpeechRecognizer.ERROR_NETWORK || e == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) m = "Listening needs an internet connection. Type instead for now.";
                if (e == 12 || e == 13) m = "Your phone needs Japanese speech. Open the Google app's voice settings and add Japanese, or type instead.";
                emit("heardError", obj("message", m));
            }
            public void onResults(Bundle b) {
                ArrayList<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                emit("heard", obj("results", new JSONArray(l == null ? new ArrayList<String>() : l)));
            }
            public void onPartialResults(Bundle b) {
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
        @JavascriptInterface public String load() { return save.getString("game", ""); }
        @JavascriptInterface public void save(String json) { save.edit().putString("game", json).apply(); }

        @JavascriptInterface public void speak(final String text, final float rate) {
            runOnUiThread(new Runnable() { public void run() {
                if (!ttsReady) { emit("noVoice", obj()); return; }
                tts.setSpeechRate(rate);
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "k");
            } });
        }
        @JavascriptInterface public void stopSpeaking() {
            runOnUiThread(new Runnable() { public void run() { if (tts != null) tts.stop(); } });
        }
        @JavascriptInterface public void installVoice() {
            runOnUiThread(new Runnable() { public void run() {
                try { startActivity(new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA)); } catch (Exception ignored) { }
            } });
        }
        @JavascriptInterface public void listen() { runOnUiThread(new Runnable() { public void run() { listenRequested = true; startEar(); } }); }
        @JavascriptInterface public void stopListening() {
            runOnUiThread(new Runnable() { public void run() { if (ear != null) ear.stopListening(); } });
        }
        @JavascriptInterface public void cancelListening() {
            runOnUiThread(new Runnable() { public void run() { listenRequested = false; if (ear != null) ear.cancel(); } });
        }

        @JavascriptInterface public String account() { return obj("connected", gpt.connected(), "email", gpt.email()).toString(); }
        @JavascriptInterface public void signOut() { gpt.signOut(); }
        @JavascriptInterface public void signIn() {
            SignInService.start(MainActivity.this);
            new Thread() { public void run() {
                try {
                    gpt.signIn(new ChatGpt.Browser() { public void open(final String url) {
                        runOnUiThread(new Runnable() { public void run() {
                            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
                            catch (Exception e) { gpt.cancelSignIn(); }
                        } });
                    } }, 10 * 60 * 1000);
                    emit("signedIn", obj("ok", true));
                } catch (Exception e) { emit("signedIn", obj("ok", false, "message", say(e))); }
                SignInService.stop(MainActivity.this);
            } }.start();
        }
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

    private static String say(Exception e) {
        if (e instanceof ChatGpt.ApiError) return e.getMessage();
        if (e instanceof java.io.IOException) return "Couldn't reach ChatGPT. Check your internet connection.";
        return "Something went wrong: " + e;
    }
}
