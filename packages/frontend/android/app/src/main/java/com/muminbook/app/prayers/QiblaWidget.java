package com.muminbook.app.prayers;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.util.Log;
import android.widget.RemoteViews;
import com.batoulapps.adhan2.Coordinates;
import com.batoulapps.adhan2.Qibla;
import com.muminbook.app.R;
import com.muminbook.app.WidgetNavigationPlugin;
import org.json.JSONException;

public final class QiblaWidget extends AppWidgetProvider {
    private static final int OPEN_REQUEST = 72;
    private static final int LIVE_REQUEST = 74;
    private static final int STOP_REQUEST = 75;
    private static final String STOP = "com.muminbook.app.widget.STOP_QIBLA";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (STOP.equals(intent.getAction())) {
            QiblaWidgetService.stop(context);
            refresh(context);
        } else {
            super.onReceive(context, intent);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        manager.updateAppWidget(ids, views(context));
    }

    @Override
    public void onDisabled(Context context) {
        QiblaWidgetService.stop(context);
    }

    static void refresh(Context context) {
        var manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, QiblaWidget.class));
        if (ids.length > 0) manager.updateAppWidget(ids, views(context));
    }

    static double direction(double latitude, double longitude) {
        // A bearing is not defined at the Kaaba or its antipode.
        double origin = Math.toRadians(latitude);
        double destination = Math.toRadians(21.4225241);
        double delta = Math.toRadians(39.8261818 - longitude);
        double cosine = Math.sin(origin) * Math.sin(destination)
            + Math.cos(origin) * Math.cos(destination) * Math.cos(delta);
        if (Math.abs(cosine) >= 1 - 1e-15) return Double.NaN;
        return new Qibla(new Coordinates(latitude, longitude)).getDirection();
    }

    static PendingIntent openAction(Context context) {
        return PendingIntent.getActivity(context, OPEN_REQUEST,
            WidgetNavigationPlugin.open(context, WidgetNavigationPlugin.OPEN_QIBLA), PendingIntent.FLAG_IMMUTABLE);
    }

    static PendingIntent stopAction(Context context) {
        return PendingIntent.getBroadcast(context, STOP_REQUEST,
            new Intent(context, QiblaWidget.class).setAction(STOP), PendingIntent.FLAG_IMMUTABLE);
    }

    private static RemoteViews views(Context context) {
        var live = QiblaWidgetService.frame();
        if (live != null) {
            int degrees = (int)Math.floorMod(Math.round(live.bearing()), 360L);
            String description = live.hint() == 0
                ? context.getString(R.string.qibla_widget_live_bearing, degrees)
                : context.getString(live.hint());
            return view(context, live.bearing(), live.heading(), description, true);
        }
        try {
            var location = new PrayerStore(context).settings().location();
            if (location == null) {
                return view(context, Double.NaN, Double.NaN,
                    context.getString(R.string.qibla_widget_needs_location), false);
            }
            double bearing = direction(location.latitude(), location.longitude());
            if (Double.isFinite(bearing)) {
                int degrees = (int)Math.floorMod(Math.round(bearing), 360L);
                return view(context, bearing, Double.NaN, context.getString(R.string.qibla_widget_bearing, degrees), false);
            }
        } catch (JSONException | RuntimeException failure) {
            Log.w("MuminbookPrayers", "Could not update the Qibla widget", failure);
        }
        return view(context, Double.NaN, Double.NaN, context.getString(R.string.qibla_widget_no_direction), false);
    }

    private static RemoteViews view(Context context, double bearing, double heading, String description, boolean running) {
        var view = new RemoteViews(context.getPackageName(), R.layout.qibla_widget);
        var open = openAction(context);
        boolean canStart = Double.isFinite(bearing);
        var control = running ? stopAction(context) : canStart
            ? PendingIntent.getForegroundService(context, LIVE_REQUEST,
                new Intent(context, QiblaWidgetService.class), PendingIntent.FLAG_IMMUTABLE)
            : open;
        view.setImageViewBitmap(R.id.qibla_widget, QiblaDotDial.render(bearing, heading, running));
        view.setContentDescription(R.id.qibla_widget, description);
        view.setOnClickPendingIntent(R.id.qibla_widget, open);
        view.setImageViewResource(R.id.qibla_widget_control, running ? R.drawable.qibla_widget_stop : R.drawable.qibla_widget_start);
        view.setContentDescription(R.id.qibla_widget_control, context.getString(running ? R.string.qibla_widget_stop
            : canStart ? R.string.qibla_widget_start : R.string.qibla_widget_open));
        view.setOnClickPendingIntent(R.id.qibla_widget_control, control);
        return view;
    }
}
