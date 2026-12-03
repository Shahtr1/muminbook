package com.muminbook.app.prayers;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.muminbook.app.MainActivity;
import com.muminbook.app.R;
import java.io.IOException;

public final class AzanPlaybackService extends Service {
    private static final int NOTIFICATION = 41;
    private static final String STOP = "com.muminbook.app.prayers.STOP";
    private final Handler timer = new Handler(Looper.getMainLooper());

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || STOP.equals(intent.getAction())) {
            stopSelf();
            return START_NOT_STICKY;
        }
        String prayer = intent.getStringExtra("prayer");
        PrayerAlarms.ensureChannel(this);
        startForeground(NOTIFICATION, notification(prayer));
        timer.removeCallbacksAndMessages(null);
        // Bound the wake lock and foreground lifetime even if a codec never reports completion.
        timer.postDelayed(() -> stopSelf(startId), 11 * 60 * 1000L);
        try {
            var store = new PrayerStore(this);
            String sound = intent.getStringExtra("sound");
            if (!store.knownSound(sound, store.sounds())) throw new IOException("Selected audio unavailable");
            AzanAudio.play(this, sound, true, () -> stopSelf(startId), () -> playbackFailed(startId));
        } catch (IOException | org.json.JSONException | RuntimeException failure) {
            Log.w("MuminbookPrayers", "Azan playback failed: " + failure.getClass().getSimpleName());
            playbackFailed(startId);
        }
        return START_NOT_STICKY;
    }

    private void playbackFailed(int startId) {
        if (Build.VERSION.SDK_INT < 33 || checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)
            == android.content.pm.PackageManager.PERMISSION_GRANTED) {
            NotificationManagerCompat.from(this).notify(NOTIFICATION + 1, new NotificationCompat.Builder(this, PrayerAlarms.CHANNEL)
                .setSmallIcon(R.drawable.mb_launcher_foreground)
                .setContentTitle("Prayer time")
                .setContentText("The selected reminder sound could not play.")
                .setSilent(true).setAutoCancel(true).build());
        }
        stopSelf(startId);
    }

    private Notification notification(String prayer) {
        var open = PendingIntent.getActivity(this, 41, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        var stop = PendingIntent.getService(this, 42, new Intent(this, AzanPlaybackService.class).setAction(STOP), PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, PrayerAlarms.CHANNEL)
            .setSmallIcon(R.drawable.mb_launcher_foreground).setContentTitle(PrayerAlarms.notificationTitle(prayer))
            .setContentText("Prayer reminder is playing").setCategory(NotificationCompat.CATEGORY_ALARM)
            .setContentIntent(open).setOnlyAlertOnce(true).setOngoing(true)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .addAction(0, "Stop sound", stop).build();
    }

    @Override
    public void onDestroy() {
        timer.removeCallbacksAndMessages(null);
        AzanAudio.stopReminder();
        stopForeground(STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }
}
