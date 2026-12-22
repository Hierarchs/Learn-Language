package com.josh.kotonoha;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.IBinder;

/** Keeps the app awake while you are in the browser signing in, so it can receive the answer. */
public class SignInService extends Service {
    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int flags, int id) {
        startForeground(1, build());
        return START_NOT_STICKY;
    }

    // Notification channels arrived in Android 8; the build kit here is older, so they are reached by name.
    private Notification build() {
        Notification.Builder b;
        try {
            Class<?> ch = Class.forName("android.app.NotificationChannel");
            Object channel = ch.getConstructor(String.class, CharSequence.class, int.class).newInstance("signin", "Sign-in", 2);
            Object nm = getSystemService(Context.NOTIFICATION_SERVICE);
            NotificationManager.class.getMethod("createNotificationChannel", ch).invoke(nm, channel);
            b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(this, "signin");
        } catch (Exception e) { b = new Notification.Builder(this); }
        return b.setSmallIcon(android.R.drawable.ic_lock_lock).setContentTitle("Kotonoha")
                .setContentText("Waiting for ChatGPT sign-in").build();
    }

    static void start(Context c) {
        Intent i = new Intent(c, SignInService.class);
        try { Context.class.getMethod("startForegroundService", Intent.class).invoke(c, i); }
        catch (Exception e) { try { c.startService(i); } catch (Exception ignored) { } }
    }
    static void stop(Context c) { c.stopService(new Intent(c, SignInService.class)); }
}
