package com.muminbook.app.recitation;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import com.muminbook.app.R;
import com.muminbook.app.WidgetNavigationPlugin;

public final class SadaWidget extends AppWidgetProvider {
    private static final String CONTROL = "com.muminbook.app.recitation.WIDGET_CONTROL";
    private static final int WIDE_WIDTH = 260;

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) show(context, manager, id, manager.getAppWidgetOptions(id));
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        show(context, manager, id, options);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (CONTROL.equals(intent.getAction())) {
            RecitationMediaService.widgetControl(context, intent.getStringExtra("control"));
        } else {
            super.onReceive(context, intent);
        }
    }

    static void refresh(Context context) {
        var manager = AppWidgetManager.getInstance(context);
        for (int id : manager.getAppWidgetIds(new ComponentName(context, SadaWidget.class))) {
            show(context, manager, id, manager.getAppWidgetOptions(id));
        }
    }

    private static void show(Context context, AppWidgetManager manager, int id, Bundle options) {
        var current = RecitationMediaService.widgetState();
        boolean playing = current != null && ("playing".equals(current.getString("status")) ||
            "buffering".equals(current.getString("status")));
        boolean wide = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH) >= WIDE_WIDTH;
        var views = new RemoteViews(context.getPackageName(), R.layout.sada_widget);
        var open = PendingIntent.getActivity(context, 0, WidgetNavigationPlugin.open(context, WidgetNavigationPlugin.OPEN_SADA),
            PendingIntent.FLAG_IMMUTABLE);
        views.setTextViewText(R.id.sada_widget_title, current == null
            ? context.getString(R.string.sada_widget) : current.getString("title"));
        views.setTextViewText(R.id.sada_widget_reciter, current == null
            ? context.getString(R.string.sada_widget_open) : current.getString("artist"));
        views.setOnClickPendingIntent(R.id.sada_widget_details, open);
        views.setOnClickPendingIntent(R.id.sada_widget_play, current == null ? open : control(context, 1, "toggle"));
        views.setImageViewResource(R.id.sada_widget_play,
            playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play);
        views.setContentDescription(R.id.sada_widget_play, context.getString(current == null
            ? R.string.sada_widget_open : playing ? R.string.recitation_pause : R.string.recitation_play));
        views.setViewVisibility(R.id.sada_widget_previous, wide && current != null ? View.VISIBLE : View.GONE);
        views.setViewVisibility(R.id.sada_widget_next, wide && current != null && current.getBoolean("canGoNext")
            ? View.VISIBLE : View.GONE);
        views.setOnClickPendingIntent(R.id.sada_widget_previous, control(context, 2, "previous"));
        views.setOnClickPendingIntent(R.id.sada_widget_next, control(context, 3, "next"));
        manager.updateAppWidget(id, views);
    }

    private static PendingIntent control(Context context, int request, String action) {
        return PendingIntent.getBroadcast(context, request,
            new Intent(context, SadaWidget.class).setAction(CONTROL).putExtra("control", action),
            PendingIntent.FLAG_IMMUTABLE);
    }
}
