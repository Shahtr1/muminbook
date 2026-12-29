package com.muminbook.app.recitation;

import android.app.PendingIntent;
import android.app.ActivityOptions;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Build;
import android.view.View;
import android.widget.RemoteViews;
import com.muminbook.app.R;
import com.muminbook.app.WidgetNavigationPlugin;

public final class SadaWidget extends AppWidgetProvider {
    private static final String CONTROL = "com.muminbook.app.recitation.WIDGET_CONTROL";
    private static final int WIDE_WIDTH = 260;
    private static final int PROGRESS_MAX = 1000;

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
            // Replace pre-upgrade widget intents retained by the launcher.
            refresh(context);
        } else if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) {
            refresh(context);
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

    static int progress(Bundle state) {
        if (state == null) return 0;
        long duration = state.getLong("duration");
        if (duration <= 0) return 0;
        long position = Math.max(0, Math.min(duration, state.getLong("position")));
        return (int) Math.round(PROGRESS_MAX * (double) position / duration);
    }

    static void refreshProgress(Context context, int progress) {
        var manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, SadaWidget.class));
        if (ids.length == 0) return;
        var views = new RemoteViews(context.getPackageName(), R.layout.sada_widget);
        views.setProgressBar(R.id.sada_widget_progress, PROGRESS_MAX, progress, false);
        manager.partiallyUpdateAppWidget(ids, views);
    }

    private static void show(Context context, AppWidgetManager manager, int id, Bundle options) {
        var current = RecitationMediaService.widgetState(context);
        boolean playing = current != null && ("playing".equals(current.getString("status")) ||
            "buffering".equals(current.getString("status")));
        boolean wide = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH) >= WIDE_WIDTH;
        var views = new RemoteViews(context.getPackageName(), R.layout.sada_widget);
        var open = activity(context, 0, WidgetNavigationPlugin.open(context, WidgetNavigationPlugin.OPEN_SADA_WIDGET));
        views.setTextViewText(R.id.sada_widget_title, current == null
            ? context.getString(R.string.sada_widget) : current.getString("title"));
        views.setTextViewText(R.id.sada_widget_reciter, current == null
            ? context.getString(R.string.sada_widget_open) : current.getString("artist"));
        views.setOnClickPendingIntent(R.id.sada_widget_card, open);
        views.setOnClickPendingIntent(R.id.sada_widget_play, current == null ? open : control(context, 1, "toggle"));
        views.setImageViewResource(R.id.sada_widget_play,
            playing ? R.drawable.sada_widget_pause_icon : R.drawable.sada_widget_play_icon);
        views.setContentDescription(R.id.sada_widget_play, context.getString(current == null
            ? R.string.sada_widget_open : playing ? R.string.recitation_pause : R.string.recitation_play));
        views.setViewVisibility(R.id.sada_widget_previous, wide && current != null ? View.VISIBLE : View.GONE);
        views.setViewVisibility(R.id.sada_widget_next, wide && current != null && current.getBoolean("canGoNext")
            ? View.VISIBLE : View.GONE);
        views.setOnClickPendingIntent(R.id.sada_widget_previous, control(context, 2, "previous"));
        views.setOnClickPendingIntent(R.id.sada_widget_next, control(context, 3, "next"));
        views.setProgressBar(R.id.sada_widget_progress, PROGRESS_MAX, progress(current), false);
        manager.updateAppWidget(id, views);
    }

    private static PendingIntent control(Context context, int request, String action) {
        return activity(context, request, new Intent(context, SadaWidgetControlActivity.class).setAction(action));
    }

    private static PendingIntent activity(Context context, int request, Intent intent) {
        var options = ActivityOptions.makeBasic();
        if (Build.VERSION.SDK_INT >= 36) {
            options.setPendingIntentCreatorBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOW_IF_VISIBLE);
        } else if (Build.VERSION.SDK_INT >= 35) {
            options.setPendingIntentCreatorBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED);
        }
        return PendingIntent.getActivity(context, request, intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_IMMUTABLE, options.toBundle());
    }
}
