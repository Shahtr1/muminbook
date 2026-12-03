package com.muminbook.app.prayers;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.os.PowerManager;
import java.io.IOException;

// All callers use the main looper. A reminder takes precedence over a preview.
final class AzanAudio {
    private static MediaPlayer current;
    private static AudioFocusRequest focus;
    private static AudioManager manager;
    private static boolean scheduled;
    private static String previewId;

    private AzanAudio() {}

    static String previewId() {
        return previewId;
    }

    static void stopPreview() {
        if (!scheduled) stop();
    }

    static void stopReminder() {
        if (scheduled) stop();
    }

    static void play(Context context, String id, boolean isReminder, Runnable finished, Runnable failed) throws IOException {
        if (!isReminder && scheduled) throw new IOException("An Azan reminder is playing.");
        PrayerSound sound = PrayerSound.forId(id);
        if (sound == PrayerSound.SILENT) throw new IOException("Silent reminders have no sound to preview.");
        stop();
        MediaPlayer player = new MediaPlayer();
        current = player;
        scheduled = isReminder;
        previewId = isReminder ? null : id;
        try {
            var attributes = new AudioAttributes.Builder()
                .setUsage(isReminder ? AudioAttributes.USAGE_ALARM : AudioAttributes.USAGE_MEDIA)
                .setContentType(isReminder ? AudioAttributes.CONTENT_TYPE_SONIFICATION : AudioAttributes.CONTENT_TYPE_MUSIC).build();
            player.setAudioAttributes(attributes);
            player.setWakeMode(context, PowerManager.PARTIAL_WAKE_LOCK);
            var phoneTone = PhoneTones.uri(id);
            if (phoneTone != null) {
                player.setDataSource(context, phoneTone);
            } else if (sound != null && sound.resourceId != 0) {
                try (var resource = context.getResources().openRawResourceFd(sound.resourceId)) {
                    player.setDataSource(resource);
                }
            } else if (sound != null) {
                var uri = RingtoneManager.getActualDefaultRingtoneUri(context, sound.ringtoneType);
                if (uri == null) throw new IOException("This device has no sound set for that choice.");
                player.setDataSource(context, uri);
            } else {
                try (var input = new java.io.FileInputStream(new PrayerStore(context).soundFile(id))) {
                    player.setDataSource(input.getFD());
                }
            }
            manager = context.getSystemService(AudioManager.class);
            focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(attributes).setOnAudioFocusChangeListener(change -> {
                    if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
                        complete(player, finished);
                    }
                }).build();
            player.setOnPreparedListener(ready -> startWhenPrepared(ready, isReminder, failed));
            player.setOnCompletionListener(done -> complete(done, finished));
            player.setOnErrorListener((brokenPlayer, what, extra) -> {
                complete(brokenPlayer, failed);
                return true;
            });
            player.prepareAsync();
        } catch (IOException | RuntimeException failure) {
            stop();
            throw failure;
        }
    }

    private static void startWhenPrepared(MediaPlayer ready, boolean isReminder, Runnable failed) {
        if (current != ready) return;
        try {
            boolean focused = manager.requestAudioFocus(focus) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
            // Like the Android clock, a user-scheduled alarm may use the alarm stream without focus.
            // The system still controls alarm volume and Do Not Disturb. Previews always require focus.
            if (focused || (isReminder && manager.getMode() == AudioManager.MODE_NORMAL)) {
                ready.start();
            } else {
                complete(ready, failed);
            }
        } catch (RuntimeException error) {
            complete(ready, failed);
        }
    }

    private static void complete(MediaPlayer player, Runnable finished) {
        if (current != player) return;
        stop();
        finished.run();
    }

    private static void stop() {
        MediaPlayer player = current;
        current = null;
        previewId = null;
        scheduled = false;
        if (player != null) player.release();
        if (manager != null && focus != null) manager.abandonAudioFocusRequest(focus);
        focus = null;
        manager = null;
    }
}
