package com.muminbook.app.prayers;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Log;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.NotificationCompat;
import com.batoulapps.adhan2.Prayer;
import com.muminbook.app.MainActivity;
import com.muminbook.app.R;
import java.time.LocalDate;
import java.util.Locale;
import org.json.JSONException;

final class PrayerAlarms {
    static final String FIRE = "com.muminbook.app.prayers.FIRE";
    static final String CHANNEL = "prayer-reminders-ringing-v1";
    private static final String PREVIOUS_CHANNEL = "prayer-reminders-vibrate";
    private static final String LEGACY_CHANNEL = "azan-playback";
    private static final int REQUEST = 40;
    private static final long LATE_LIMIT = 5 * 60 * 1000;

    private PrayerAlarms() {}

    static void ensureChannel(Context context) {
        var channel = new NotificationChannel(CHANNEL, "Prayer reminders", NotificationManager.IMPORTANCE_HIGH);
        channel.setSound(null, null);
        channel.enableVibration(true);
        context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }

    static String notificationTitle(String prayer) {
        return prayer == null ? "Prayer time" : "Time for " + prayer.charAt(0) + prayer.substring(1).toLowerCase(Locale.ROOT);
    }

    static boolean notificationsAllowed(Context context) {
        if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) return false;
        var manager = context.getSystemService(NotificationManager.class);
        var channel = manager.getNotificationChannel(CHANNEL);
        if (channel == null) channel = manager.getNotificationChannel(PREVIOUS_CHANNEL);
        if (channel == null) channel = manager.getNotificationChannel(LEGACY_CHANNEL);
        return channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    static boolean exactAllowed(Context context) {
        return Build.VERSION.SDK_INT < 31 || context.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }

    static boolean hasAlarm(Context context) {
        return PendingIntent.getBroadcast(context, REQUEST,
            new Intent(context, PrayerReceiver.class).setAction(FIRE),
            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE) != null;
    }

    static boolean reconcile(Context context) {
        var alarms = context.getSystemService(AlarmManager.class);
        Intent intent = new Intent(context, PrayerReceiver.class).setAction(FIRE);
        try {
            PrayerStore store = new PrayerStore(context);
            PrayerSettings settings = store.settings();
            var next = PrayerSchedule.next(settings, System.currentTimeMillis(), settings.enabled(), store.played());
            if (next != null && notificationsAllowed(context) && exactAllowed(context)) {
                intent.putExtra("prayer", next.prayer().name()).putExtra("time", next.time())
                    .putExtra("date", next.date().toString());
                // Exactly one PendingIntent is replaced on changes. The next occurrence is armed when this one fires.
                var pending = PendingIntent.getBroadcast(context, REQUEST, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.time(), pending);
                return true;
            }
        } catch (JSONException | RuntimeException failure) {
            Log.w("MuminbookPrayers", "Could not schedule Azan reminder: " + failure.getClass().getSimpleName());
        }
        var existing = PendingIntent.getBroadcast(context, REQUEST, intent,
            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        if (existing != null) {
            alarms.cancel(existing);
            existing.cancel();
        }
        return false;
    }

    static void deliver(Context context, Intent intent) {
        long now = System.currentTimeMillis();
        long time = intent.getLongExtra("time", 0);
        try {
            if (now < time || now - time >= LATE_LIMIT || !notificationsAllowed(context) || !exactAllowed(context)) return;
            var prayer = Prayer.valueOf(intent.getStringExtra("prayer"));
            var date = LocalDate.parse(intent.getStringExtra("date"));
            var store = new PrayerStore(context);
            var settings = store.settings();
            var mode = settings.modeFor(prayer);
            if (settings.location() == null || mode == PrayerSettings.Mode.OFF) return;
            Long currentTime = PrayerSchedule.times(settings, date).get(prayer);
            if (currentTime == null || currentTime != time) return;
            // Check current settings and claim the date/prayer before starting audio, including after clock rollback.
            if (store.markPlayed(new PrayerSchedule.Occurrence(prayer, date, time))) {
                if (mode == PrayerSettings.Mode.VIBRATE) {
                    notifyWithVibration(context, prayer);
                } else {
                    context.startForegroundService(new Intent(context, AzanPlaybackService.class)
                        .putExtra("sound", settings.soundFor(prayer, mode)).putExtra("prayer", prayer.name()));
                }
            }
        } catch (JSONException | RuntimeException failure) {
            Log.w("MuminbookPrayers", "Could not deliver Azan reminder: " + failure.getClass().getSimpleName());
        } finally {
            reconcile(context);
        }
    }

    private static void notifyWithVibration(Context context, Prayer prayer) {
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED) return;
        ensureChannel(context);
        int id = 50 + prayer.ordinal();
        var open = PendingIntent.getActivity(context, id, new Intent(context, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        NotificationManagerCompat.from(context).notify(id, new NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.mb_launcher_foreground)
            .setContentTitle(notificationTitle(prayer.name()))
            .setContentIntent(open).setCategory(NotificationCompat.CATEGORY_ALARM).setAutoCancel(true).build());
    }
}
