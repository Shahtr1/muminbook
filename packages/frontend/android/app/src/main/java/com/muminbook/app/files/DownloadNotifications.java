package com.muminbook.app.files;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;

public final class DownloadNotifications {
    // Retain the existing channel ID so users keep their notification settings.
    private static final String CHANNEL = "sada_downloads";

    private DownloadNotifications() {}

    public static void show(Context context, String tag, int id, String title, String message,
                            int maximum, int progress, boolean running, boolean success,
                            PendingIntent open, Notification.Action action) {
        var manager = context.getSystemService(NotificationManager.class);
        if (!manager.areNotificationsEnabled()) return;
        manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Downloads", NotificationManager.IMPORTANCE_LOW));
        var notification = new Notification.Builder(context, CHANNEL)
            .setSmallIcon(success ? android.R.drawable.stat_sys_download_done : android.R.drawable.stat_sys_download)
            .setContentTitle(title)
            .setContentText(message)
            .setStyle(new Notification.BigTextStyle().bigText(message))
            .setOnlyAlertOnce(true)
            .setOngoing(running)
            .setAutoCancel(!running);
        if (open != null) notification.setContentIntent(open);
        if (running) notification.setProgress(maximum, progress, maximum == 0);
        if (action != null) notification.addAction(action);
        manager.notify(tag, id, notification.build());
    }
}
