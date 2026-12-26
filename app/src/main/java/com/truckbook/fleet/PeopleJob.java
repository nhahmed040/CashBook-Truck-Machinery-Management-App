package com.truckbook.fleet;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * About every 15 minutes (Android chooses the moment) while the phone is online and the app is not on the screen:
 * PeopleCheck, and a notification for what is new. Runs only while somebody is signed in and wants it.
 */
public final class PeopleJob extends JobService {
    private static final int JOB = 7301;
    private static final String PREFS = "people_watch", CHANNEL = "people";
    static final String EXTRA = "people_open";
    /** The app is on the screen: it shows the news by itself. */
    static volatile boolean visible;

    private volatile Thread work;

    /** json from the page (see watch() in people.js), or "" to stop. */
    static void watch(Context c, String json) {
        SharedPreferences sp = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;
        if (json == null || json.isEmpty()) {
            sp.edit().clear().apply();
            js.cancel(JOB);
            return;
        }
        String was = sp.getString("w", "");
        if (!json.equals(was)) {
            SharedPreferences.Editor e = sp.edit().putString("w", json);
            if (!field(json, "uid").equals(field(was, "uid"))) e.remove("tok").remove("exp");
            e.apply();
        }
        if (js.getPendingJob(JOB) == null) {
            js.schedule(new JobInfo.Builder(JOB, new ComponentName(c, PeopleJob.class))
                    .setPeriodic(15 * 60 * 1000L)
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setPersisted(true)
                    .build());
        }
    }

    private static String field(String json, String k) {
        try { return new JSONObject(json).optString(k); } catch (Exception e) { return ""; }
    }

    /** The same short name in every app on this phone. */
    static String phone() {
        try {
            byte[] h = MessageDigest.getInstance("SHA-256").digest((Build.FINGERPRINT + Build.MODEL + Build.TIME).getBytes(StandardCharsets.UTF_8));
            StringBuilder b = new StringBuilder("p");
            for (int i = 0; i < 6; i++) b.append(String.format("%02x", h[i]));
            return b.toString();
        } catch (Exception e) {
            return "phone";
        }
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        if (visible) return false;
        work = new Thread(() -> {
            try { look(); } catch (Exception ignored) { /* the next time */ }
            jobFinished(params, false);
        });
        work.start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        Thread t = work;
        if (t != null) t.interrupt();
        return false;   // it comes again by itself
    }

    private void look() throws Exception {
        SharedPreferences sp = getSharedPreferences(PREFS, MODE_PRIVATE);
        String json = sp.getString("w", "");
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (json.isEmpty() || nm == null || !nm.areNotificationsEnabled()) return;
        JSONObject w = new JSONObject(json);
        PeopleCheck pc = new PeopleCheck(w, phone());
        pc.idToken = sp.getString("tok", "");
        pc.expires = sp.getLong("exp", 0);
        try {
            for (PeopleCheck.Item i : pc.run()) show(nm, w.optString("title"), i);
        } catch (PeopleCheck.SignedOut e) {
            watch(this, "");
            return;
        }
        if (json.equals(sp.getString("w", ""))) sp.edit().putString("tok", pc.idToken).putLong("exp", pc.expires).apply();
    }

    private void show(NotificationManager nm, String title, PeopleCheck.Item i) {
        nm.createNotificationChannel(new NotificationChannel(CHANNEL, "People and sharing", NotificationManager.IMPORTANCE_DEFAULT));
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        open.putExtra(EXTRA, true);
        PendingIntent pi = PendingIntent.getActivity(this, JOB, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        nm.notify(20000 + (i.key.hashCode() & 0x3fff), new Notification.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_launcher)
                .setContentTitle(title)
                .setContentText(i.text)
                .setStyle(new Notification.BigTextStyle().bigText(i.text))
                .setContentIntent(pi)
                .setAutoCancel(true)
                .build());
    }
}
