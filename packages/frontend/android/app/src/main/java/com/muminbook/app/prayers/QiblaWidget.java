package com.muminbook.app.prayers;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Bitmap;
import android.util.Log;
import android.widget.RemoteViews;
import com.batoulapps.adhan2.Coordinates;
import com.batoulapps.adhan2.Qibla;
import com.muminbook.app.R;
import com.muminbook.app.WidgetNavigationPlugin;
import org.json.JSONException;

public final class QiblaWidget extends AppWidgetProvider {
    private static final int OPEN_REQUEST = 72;

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        manager.updateAppWidget(ids, views(context));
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

    private static RemoteViews views(Context context) {
        var view = new RemoteViews(context.getPackageName(), R.layout.qibla_widget);
        var open = PendingIntent.getActivity(context, OPEN_REQUEST,
            WidgetNavigationPlugin.open(context, WidgetNavigationPlugin.OPEN_QIBLA), PendingIntent.FLAG_IMMUTABLE);
        view.setOnClickPendingIntent(R.id.qibla_widget, open);
        var label = context.getString(R.string.qibla_widget);
        Bitmap bitmap;
        String description;
        try {
            var location = new PrayerStore(context).settings().location();
            if (location == null) {
                bitmap = PrayerDotDisplay.render(label, context.getString(R.string.qibla_widget_set_location));
                description = context.getString(R.string.qibla_widget_needs_location);
            } else {
                double bearing = direction(location.latitude(), location.longitude());
                if (Double.isFinite(bearing)) {
                    int degrees = (int)Math.floorMod(Math.round(bearing), 360L);
                    bitmap = PrayerDotDisplay.renderQibla(bearing, degrees);
                    description = context.getString(R.string.qibla_widget_bearing, degrees);
                } else {
                    bitmap = PrayerDotDisplay.render(label, context.getString(R.string.qibla_widget_unavailable));
                    description = context.getString(R.string.qibla_widget_no_direction);
                }
            }
        } catch (JSONException | RuntimeException failure) {
            Log.w("MuminbookPrayers", "Could not update the Qibla widget", failure);
            bitmap = PrayerDotDisplay.render(label, context.getString(R.string.qibla_widget_unavailable));
            description = context.getString(R.string.qibla_widget_no_direction);
        }
        view.setImageViewBitmap(R.id.qibla_widget, bitmap);
        view.setContentDescription(R.id.qibla_widget, description);
        return view;
    }
}
