package com.muminbook.app.prayers;

import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import org.json.JSONException;
import org.json.JSONObject;

final class PrayerStore {
    private static final int MAX_BYTES = 20 * 1024 * 1024;
    private static final long MAX_IMPORTED_BYTES = 100L * 1024 * 1024;
    private static final int MAX_DURATION_MS = 10 * 60 * 1000;
    private static final Pattern SOUND_ID = Pattern.compile("[a-f0-9-]{36}");
    private final Context context;
    private final SharedPreferences data;

    PrayerStore(Context context) {
        this.context = context.getApplicationContext();
        data = this.context.getSharedPreferences("prayers", Context.MODE_PRIVATE);
    }

    PrayerSettings settings() throws JSONException {
        var settings = PrayerSettings.read(new JSONObject(data.getString("settings", "{}")));
        JSONObject sounds = sounds();
        if (!isAzanSound(settings.azanSound(), "azan", sounds)) settings = settings.withoutSound(settings.azanSound());
        if (!isAzanSound(settings.fajrAzanSound(), "fajr", sounds)) settings = settings.withoutSound(settings.fajrAzanSound());
        return settings;
    }

    void save(PrayerSettings settings) throws JSONException, IOException {
        JSONObject sounds = sounds();
        if (!isAzanSound(settings.azanSound(), "azan", sounds)
            || !isAzanSound(settings.fajrAzanSound(), "fajr", sounds)
            || !PrayerSettings.isPhoneSound(settings.phoneSound())) {
            throw new IOException("Choose existing recordings for Azan and Fajr Azan, and an existing phone sound.");
        }
        commit(data.edit().putString("settings", settings.json().toString()));
    }

    JSONObject sounds() throws JSONException {
        return new JSONObject(data.getString("sounds", "{}"));
    }

    private boolean isAzanSound(String id, String group, JSONObject sounds) {
        var builtIn = PrayerSound.forId(id);
        return builtIn != null ? group.equals(builtIn.group) : sounds.has(id) && knownSound(id, sounds);
    }

    boolean knownSound(String id, JSONObject sounds) {
        return PrayerSound.forId(id) != null || PhoneTones.isTone(id) ||
            (id != null && sounds.has(id) && SOUND_ID.matcher(id).matches() && soundFile(id).isFile());
    }

    File soundFile(String id) {
        if (!SOUND_ID.matcher(id).matches()) throw new IllegalArgumentException("Invalid sound ID");
        return new File(new File(context.getFilesDir(), "azan-audio"), id);
    }

    void importSound(Uri uri) throws IOException, JSONException {
        String id = UUID.randomUUID().toString();
        File file = soundFile(id);
        File directory = file.getParentFile();
        if (!directory.isDirectory() && !directory.mkdirs()) throw new IOException("Could not create audio storage.");

        long used = 0;
        File[] imports = directory.listFiles((parent, name) -> SOUND_ID.matcher(name).matches());
        if (imports == null) throw new IOException("Could not check Adhan audio storage.");
        for (File imported : imports) used += imported.length();
        if (used >= MAX_IMPORTED_BYTES) throw new IOException("Remove an imported Adhan sound to free storage.");

        File pending = File.createTempFile("incoming-", ".audio", directory);
        boolean saved = false;
        try {
            // Copy while the picker grant is valid. Cloud providers and deleted originals cannot be relied on at prayer time.
            try (var input = context.getContentResolver().openInputStream(uri); var output = new FileOutputStream(pending)) {
                if (input == null) throw new IOException("Could not open the selected file.");
                byte[] buffer = new byte[16 * 1024];
                int total = 0;
                for (int read; (read = input.read(buffer)) != -1;) {
                    total += read;
                    if (total > MAX_BYTES) throw new IOException("Choose an audio file of 20 MB or less.");
                    if (used + total > MAX_IMPORTED_BYTES) throw new IOException("Remove an imported Adhan sound to free storage.");
                    output.write(buffer, 0, read);
                }
            }
            validateAudio(pending);
            String label = displayName(uri);
            if (!pending.renameTo(file)) throw new IOException("Could not save the audio file.");
            commit(data.edit().putString("sounds", sounds().put(id, label).toString()));
            saved = true;
        } finally {
            if (pending.exists()) pending.delete();
            if (!saved && file.exists()) file.delete();
        }
    }

    private void validateAudio(File pending) throws IOException {
        MediaMetadataRetriever media = new MediaMetadataRetriever();
        try {
            media.setDataSource(pending.getPath());
            if (!"yes".equals(media.extractMetadata(MediaMetadataRetriever.METADATA_KEY_HAS_AUDIO)) ||
                "yes".equals(media.extractMetadata(MediaMetadataRetriever.METADATA_KEY_HAS_VIDEO))) {
                throw new IllegalArgumentException("Audio only");
            }
            long duration = Long.parseLong(media.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION));
            if (duration <= 0) throw new IllegalArgumentException("Empty audio");
            if (duration > MAX_DURATION_MS) throw new IOException("Choose an audio file no longer than 10 minutes.");
        } catch (RuntimeException failure) {
            throw new IOException("Choose an audio file your device can play.");
        } finally {
            media.release();
        }
    }

    private String displayName(Uri uri) {
        try (Cursor cursor = context.getContentResolver().query(uri,
            new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                String label = cursor.getString(0);
                if (label != null) {
                    label = label.replaceAll("[\\p{Cntrl}\\p{Cf}]", "").trim();
                    if (!label.isEmpty()) return label.substring(0, Math.min(label.length(), 100));
                }
            }
        }
        return "Imported audio";
    }

    void deleteSound(String id) throws IOException, JSONException {
        JSONObject sounds = sounds();
        if (id == null || !SOUND_ID.matcher(id).matches() || !sounds.has(id)) {
            throw new IOException("This sound is not in your library.");
        }
        sounds.remove(id);
        // Change the references in the same commit so an alarm never selects a removed sound.
        commit(data.edit().putString("sounds", sounds.toString())
            .putString("settings", settings().withoutSound(id).json().toString()));
        soundFile(id).delete();
    }

    Set<String> played() {
        return new HashSet<>(data.getStringSet("played", Collections.emptySet()));
    }

    boolean markPlayed(PrayerSchedule.Occurrence event) {
        Set<String> played = played();
        String cutoff = event.date().minusDays(7).toString();
        played.removeIf(key -> key.compareTo(cutoff) < 0);
        return played.add(event.key()) && data.edit().putStringSet("played", played).commit();
    }

    private void commit(SharedPreferences.Editor edit) throws IOException {
        if (!edit.commit()) throw new IOException("Could not save prayer settings on this device.");
    }
}
