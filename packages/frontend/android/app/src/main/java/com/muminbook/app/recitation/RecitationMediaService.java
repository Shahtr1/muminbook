package com.muminbook.app.recitation;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import com.muminbook.app.MainActivity;
import com.muminbook.app.R;

public final class RecitationMediaService extends Service {
    static final String TRANSPORT = "com.muminbook.app.recitation.TRANSPORT";
    private static final String CHANNEL = "quran-recitation";
    private static final String DISMISS = "dismiss";
    private static final int NOTIFICATION = 51;
    private static final long PAUSE_TIMEOUT = 10 * 60 * 1000L;
    // Plugin calls and service lifecycle callbacks run on the main thread.
    private static RecitationMediaService running;
    private static Bundle latest;
    private static boolean starting;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable expire = this::close;
    private MediaSession session;
    private NotificationManager notifications;
    private PendingIntent openApp;
    private Bundle shown;
    private boolean foreground;

    static void publish(Context context, Bundle state) {
        int previousProgress = SadaWidget.progress(latest);
        boolean updateWidget = latest == null || state == null ? latest != state :
            latest.getInt("id") != state.getInt("id") ||
            !java.util.Objects.equals(latest.getString("status"), state.getString("status")) ||
            !java.util.Objects.equals(latest.getString("title"), state.getString("title")) ||
            !java.util.Objects.equals(latest.getString("artist"), state.getString("artist")) ||
            latest.getBoolean("canGoNext") != state.getBoolean("canGoNext");
        latest = state;
        if (state != null) SadaWidgetPlayback.save(context, state);
        if (updateWidget) {
            SadaWidget.refresh(context);
        } else {
            int progress = SadaWidget.progress(state);
            if (progress != previousProgress) SadaWidget.refreshProgress(context, progress);
        }
        if (running != null) {
            if (state == null) running.close();
            else running.show(state);
        } else if (!starting && isActive(state)) {
            context.startForegroundService(new Intent(context, RecitationMediaService.class)
                .putExtra("initial", state));
            starting = true;
        }
    }

    static Bundle widgetState(Context context) {
        return latest != null ? latest : SadaWidgetPlayback.read(context);
    }

    static boolean widgetControl(Context context, String action) {
        if (latest == null) return false;
        String command = switch (action) {
            case "toggle" -> isActive(latest) ? "pause" : "play";
            case "previous", "next" -> action;
            default -> null;
        };
        if (command != null) {
            context.sendBroadcast(new Intent(TRANSPORT).setPackage(context.getPackageName())
                .putExtra("id", latest.getInt("id")).putExtra("action", command));
        }
        return command != null;
    }

    private static boolean isActive(Bundle state) {
        return state != null && ("playing".equals(state.getString("status")) ||
            "buffering".equals(state.getString("status")));
    }

    @Override
    public void onCreate() {
        super.onCreate();
        notifications = getSystemService(NotificationManager.class);
        notifications.createNotificationChannel(new NotificationChannel(
            CHANNEL, getString(R.string.recitation_channel), NotificationManager.IMPORTANCE_LOW));
        openApp = PendingIntent.getActivity(this, NOTIFICATION,
            new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE);
        session = new MediaSession(this, "QuranRecitation");
        session.setSessionActivity(openApp);
        session.setPlaybackToLocal(new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { dispatch("play", -1); }
            @Override public void onPause() { dispatch("pause", -1); }
            @Override public void onStop() { dispatch("pause", -1); }
            @Override public void onSkipToPrevious() { dispatch("previous", -1); }
            @Override public void onSkipToNext() { dispatch("next", -1); }
            @Override public void onSeekTo(long position) { dispatch("seek", position); }
        });
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            close();
        } else if (DISMISS.equals(intent.getAction())) {
            if (!isActive(shown)) close();
        } else if (intent.hasExtra("initial")) {
            starting = false;
            running = this;
            show(isActive(latest) ? latest : intent.getBundleExtra("initial"));
            if (latest == null) close();
            else if (!isActive(latest)) show(latest);
        } else if (shown != null && intent.getIntExtra("id", 0) == shown.getInt("id")) {
            dispatch(intent.getAction(), -1);
        }
        return START_NOT_STICKY;
    }

    private void show(Bundle state) {
        boolean active = isActive(state);
        int playback = switch (state.getString("status", "paused")) {
            case "playing" -> PlaybackState.STATE_PLAYING;
            case "buffering" -> PlaybackState.STATE_BUFFERING;
            default -> PlaybackState.STATE_PAUSED;
        };
        long duration = state.getLong("duration");
        boolean canGoNext = state.getBoolean("canGoNext");
        long actions = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE |
            PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_PREVIOUS;
        if (canGoNext) actions |= PlaybackState.ACTION_SKIP_TO_NEXT;
        if (duration > 0) actions |= PlaybackState.ACTION_SEEK_TO;
        session.setMetadata(new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, state.getString("title"))
            .putString(MediaMetadata.METADATA_KEY_ARTIST, state.getString("artist"))
            .putLong(MediaMetadata.METADATA_KEY_DURATION, duration).build());
        session.setPlaybackState(new PlaybackState.Builder().setActions(actions)
            .setState(playback, state.getLong("position"),
                playback == PlaybackState.STATE_PLAYING ? 1f : 0f, SystemClock.elapsedRealtime())
            .build());
        session.setActive(true);
        shown = state;
        var notification = notification(state, active, canGoNext);
        handler.removeCallbacks(expire);
        if (active && !foreground) {
            startForeground(NOTIFICATION, notification);
            foreground = true;
        } else {
            if (foreground && !active) {
                stopForeground(STOP_FOREGROUND_DETACH);
                foreground = false;
            }
            notifications.notify(NOTIFICATION, notification);
        }
        if (!active) handler.postDelayed(expire, PAUSE_TIMEOUT);
    }

    private Notification notification(Bundle state, boolean active, boolean canGoNext) {
        int id = state.getInt("id");
        var builder = new Notification.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.mb_launcher_foreground)
            .setContentTitle(state.getString("title"))
            .setContentText(state.getString("artist"))
            .setColor(getColor(R.color.recitation_media_surface))
            .setColorized(true)
            .setContentIntent(openApp)
            .setDeleteIntent(control(DISMISS, id, 4))
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setOnlyAlertOnce(true)
            .setOngoing(active)
            .addAction(action(android.R.drawable.ic_media_previous, R.string.recitation_previous,
                "previous", id, 1))
            .addAction(action(
                active ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                active ? R.string.recitation_pause : R.string.recitation_play,
                active ? "pause" : "play", id, 2));
        long duration = state.getLong("duration");
        if (duration > 0) {
            builder.setSubText(playbackTime(Math.min(duration, state.getLong("position"))) + " / " +
                playbackTime(duration));
        }
        if (canGoNext) builder.addAction(action(
            android.R.drawable.ic_media_next, R.string.recitation_next, "next", id, 3));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            builder.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        }
        return builder.setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken())
            .setShowActionsInCompactView(canGoNext ? new int[]{0, 1, 2} : new int[]{0, 1}))
            .build();
    }

    private String playbackTime(long millis) {
        long seconds = Math.max(0, millis / 1000);
        long minutes = seconds / 60;
        return minutes < 60
            ? String.format(java.util.Locale.getDefault(), "%d:%02d", minutes, seconds % 60)
            : String.format(java.util.Locale.getDefault(), "%d:%02d:%02d", minutes / 60, minutes % 60, seconds % 60);
    }

    private Notification.Action action(int icon, int label, String action, int id, int requestCode) {
        return new Notification.Action.Builder(
            Icon.createWithResource("android", icon), getString(label), control(action, id, requestCode))
            .build();
    }

    private PendingIntent control(String action, int id, int requestCode) {
        return PendingIntent.getService(this, requestCode,
            new Intent(this, RecitationMediaService.class).setAction(action).putExtra("id", id),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private void dispatch(String action, long position) {
        if (shown == null) return;
        var command = new Intent(TRANSPORT).setPackage(getPackageName())
            .putExtra("id", shown.getInt("id")).putExtra("action", action);
        if (position >= 0) command.putExtra("position", position);
        sendBroadcast(command);
    }

    private void close() {
        if (running == this) running = null;
        shown = null;
        stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        if (running == this) publish(this, null);
        else close();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        if (running == this) running = null;
        handler.removeCallbacks(expire);
        session.release();
        stopForeground(STOP_FOREGROUND_REMOVE);
        notifications.cancel(NOTIFICATION);
        super.onDestroy();
    }
}
