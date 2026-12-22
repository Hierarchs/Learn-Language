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
    // Leave time to close the callback before the Android 14+ short-service limit.
    static final int WAIT_MS = Build.VERSION.SDK_INT >= 34 ? 150000 : 600000;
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
            handler.postDelayed(() -> stopSelf(id), WAIT_MS + 10000);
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
