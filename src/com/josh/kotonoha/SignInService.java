package com.josh.kotonoha;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

/** Keep the local callback available during a user-initiated browser sign-in. */
public class SignInService extends Service {
    private static final String CHANNEL = "signin";
    // How long the game waits for the browser. The wait outlives the service: the
    // phone may pause the game in the background, and it catches up when reopened.
    static final int WAIT_MS = 600000;
    // Android 14+ ends a short service after about three minutes.
    private static final int AWAKE_MS = Build.VERSION.SDK_INT >= 34 ? 160000 : WAIT_MS + 10000;
    private final Handler handler = new Handler(Looper.getMainLooper());

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int flags, int id) {
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Sign-in",
                NotificationManager.IMPORTANCE_LOW));
        Notification notice = new Notification.Builder(this, CHANNEL)
                .setSmallIcon(android.R.drawable.ic_lock_lock)
                .setContentTitle(getApplicationInfo().loadLabel(getPackageManager()))
                .setContentText("Waiting for ChatGPT sign-in").build();
        try {
            startForeground(1, notice);
            // Stop independently of the browser and token exchange, even on a stalled request.
            handler.postDelayed(() -> stopSelf(id), AWAKE_MS);
        } catch (IllegalStateException | SecurityException e) {
            stopSelf(id);
        }
        return START_NOT_STICKY;
    }

    @Override public void onTimeout(int startId) { stopSelf(startId); }
    @Override public void onTimeout(int startId, int type) { stopSelf(startId); }

    @Override public void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    static void start(Context c) {
        try { c.startForegroundService(new Intent(c, SignInService.class)); }
        catch (IllegalStateException | SecurityException ignored) {
            // The sign-in listener can still finish if the process stays alive.
        }
    }

    static void stop(Context c) { c.stopService(new Intent(c, SignInService.class)); }
}
