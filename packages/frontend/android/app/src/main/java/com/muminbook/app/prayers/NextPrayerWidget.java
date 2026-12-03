package com.muminbook.app.prayers;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.text.format.DateFormat;
import android.util.Log;
import android.widget.RemoteViews;
import com.muminbook.app.MainActivity;
import com.muminbook.app.R;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.Locale;
import org.json.JSONException;

public final class NextPrayerWidget extends AppWidgetProvider {
    private static final String REFRESH = "com.muminbook.app.prayers.REFRESH_WIDGET";
    private static final int REFRESH_REQUEST = 70;
    private static final int OPEN_REQUEST = 71;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (REFRESH.equals(intent.getAction())) {
            refresh(context);
        } else {
            super.onReceive(context, intent);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        refresh(context);
    }

    @Override
    public void onDisabled(Context context) {
        cancelRefresh(context);
    }

    static void refresh(Context context) {
        var manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, NextPrayerWidget.class));
        if (ids.length == 0) return;
        cancelRefresh(context);
        try {
            var settings = new PrayerStore(context).settings();
            var next = PrayerSchedule.next(settings, System.currentTimeMillis(), PrayerSettings.DAILY, Collections.emptySet());
            if (next == null) {
                String message = settings.location() == null ? "Set location" : "Unavailable";
                manager.updateAppWidget(ids, views(context, "Next prayer", message, "Next prayer. " + message));
                return;
            }
            String pattern = DateFormat.is24HourFormat(context) ? "HH:mm" : "h:mm a";
            String time = DateTimeFormatter.ofPattern(pattern, Locale.US)
                .withZone(settings.location().zoneId()).format(Instant.ofEpochMilli(next.time()));
            String name = next.prayer().name();
            manager.updateAppWidget(ids, views(context, "Next prayer · " + name, time,
                "Next prayer: " + name + " at " + time));
            scheduleRefresh(context, next.time());
        } catch (JSONException | RuntimeException failure) {
            Log.w("MuminbookPrayers", "Could not update the next-prayer widget", failure);
            manager.updateAppWidget(ids, views(context, "Next prayer", "Unavailable", "Next prayer unavailable"));
        }
    }

    private static RemoteViews views(Context context, String label, String value, String description) {
        var view = new RemoteViews(context.getPackageName(), R.layout.next_prayer_widget);
        var open = PendingIntent.getActivity(context, OPEN_REQUEST, new Intent(context, MainActivity.class),
            PendingIntent.FLAG_IMMUTABLE);
        view.setImageViewBitmap(R.id.next_prayer_widget,
            PrayerDotDisplay.render(label, value, context.getColor(R.color.ic_launcher_background)));
        view.setContentDescription(R.id.next_prayer_widget, description);
        view.setOnClickPendingIntent(R.id.next_prayer_widget, open);
        return view;
    }

    private static void scheduleRefresh(Context context, long time) {
        var alarm = context.getSystemService(AlarmManager.class);
        var pending = refreshIntent(context, PendingIntent.FLAG_UPDATE_CURRENT);
        if (PrayerAlarms.exactAllowed(context)) {
            try {
                alarm.setExact(AlarmManager.RTC, time, pending);
                return;
            } catch (SecurityException ignored) {
                // Exact alarm access may have been revoked while the widget was rendering.
            }
        }
        alarm.set(AlarmManager.RTC, time, pending);
    }

    private static void cancelRefresh(Context context) {
        var pending = refreshIntent(context, PendingIntent.FLAG_NO_CREATE);
        if (pending != null) {
            context.getSystemService(AlarmManager.class).cancel(pending);
            pending.cancel();
        }
    }

    private static PendingIntent refreshIntent(Context context, int flags) {
        return PendingIntent.getBroadcast(context, REFRESH_REQUEST,
            new Intent(context, NextPrayerWidget.class).setAction(REFRESH), flags | PendingIntent.FLAG_IMMUTABLE);
    }
}
