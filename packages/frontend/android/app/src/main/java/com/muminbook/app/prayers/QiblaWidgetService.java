package com.muminbook.app.prayers;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.util.Log;
import android.view.WindowManager;
import androidx.core.app.NotificationCompat;
import com.muminbook.app.R;
import org.json.JSONException;

public final class QiblaWidgetService extends Service {
    private static final String CHANNEL = "qibla_compass";
    private static final int NOTIFICATION = 73;
    private static final long SESSION_MILLIS = 45_000L;

    record Frame(double bearing, double heading, int hint) {}

    private static Frame frame;
    private final Handler timer = new Handler(Looper.getMainLooper());
    private final Runnable expire = this::stopSelf;
    private QiblaHeadingSensor sensor;

    static Frame frame() {
        return frame;
    }

    static void stop(Context context) {
        frame = null;
        context.stopService(new Intent(context, QiblaWidgetService.class));
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        var windows = getSystemService(WindowManager.class);
        sensor = new QiblaHeadingSensor(this, () -> windows.getDefaultDisplay().getRotation(), 200, this::publish);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            var notification = notification();
            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(NOTIFICATION, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SHORT_SERVICE);
            } else {
                startForeground(NOTIFICATION, notification);
            }
            var location = new PrayerStore(this).settings().location();
            double bearing = location == null ? Double.NaN : QiblaWidget.direction(location.latitude(), location.longitude());
            if (!Double.isFinite(bearing) || !sensor.start(location.latitude(), location.longitude())) {
                stopSelf(startId);
                return START_NOT_STICKY;
            }
            frame = new Frame(bearing, Double.NaN, R.string.qibla_widget_starting);
            QiblaWidget.refresh(this);
            timer.removeCallbacks(expire);
            timer.postDelayed(expire, SESSION_MILLIS);
        } catch (JSONException | RuntimeException failure) {
            Log.w("MuminbookPrayers", "Could not start the live Qibla widget", failure);
            stopSelf(startId);
        }
        return START_NOT_STICKY;
    }

    private void publish(QiblaHeading.Reading reading) {
        if (frame == null) return;
        int hint = switch (reading.status()) {
            case INTERFERENCE -> R.string.qibla_widget_interference;
            case CALIBRATE -> R.string.qibla_widget_calibrate;
            case HOLD_FLAT -> R.string.qibla_widget_hold_flat;
            case READY -> 0;
        };
        double heading = Double.isFinite(reading.degrees()) ? Math.rint(reading.degrees()) : Double.NaN;
        var next = new Frame(frame.bearing(), heading, hint);
        if (!next.equals(frame)) {
            frame = next;
            QiblaWidget.refresh(this);
        }
    }

    private Notification notification() {
        var channel = new NotificationChannel(CHANNEL, getString(R.string.qibla_widget_live), NotificationManager.IMPORTANCE_LOW);
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
        return new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.qibla_widget_start)
            .setContentTitle(getString(R.string.qibla_widget_live))
            .setContentText(getString(R.string.qibla_widget_notification))
            .setContentIntent(QiblaWidget.openAction(this))
            .setSilent(true)
            .setOngoing(true)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .addAction(0, getString(R.string.qibla_widget_stop), QiblaWidget.stopAction(this))
            .build();
    }

    @Override
    public void onTimeout(int startId) {
        stopSelf(startId);
    }

    @Override
    public void onDestroy() {
        timer.removeCallbacks(expire);
        sensor.pause();
        frame = null;
        stopForeground(STOP_FOREGROUND_REMOVE);
        QiblaWidget.refresh(this);
        super.onDestroy();
    }
}
