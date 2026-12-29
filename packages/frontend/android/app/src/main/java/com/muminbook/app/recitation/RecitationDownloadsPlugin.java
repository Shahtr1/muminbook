package com.muminbook.app.recitation;

import android.Manifest;
import android.app.DownloadManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Environment;
import android.os.Build;
import android.text.format.Formatter;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.muminbook.app.files.DownloadNotifications;
import java.io.File;
import java.lang.ref.WeakReference;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.json.JSONException;

@CapacitorPlugin(name = "RecitationDownloads", permissions = {
    @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
})
public class RecitationDownloadsPlugin extends Plugin {
    private static final String DIRECTORY = "sada";
    static final int NOTIFICATION_ID = 4061;
    private static final String DOWNLOAD_PREFS = "sada-downloads";
    private static final int MAX_BATCH_ITEMS = 570;
    private static final int MAX_BATCHES = 4;
    private static final long FREE_SPACE_RESERVE = 512L * 1024 * 1024;
    private static final long UNKNOWN_RECORDING_BYTES = 32L * 1024 * 1024;
    private static final String DEVICE_FULL = "Not enough free space on this device. Free up storage and retry.";
    private static final String STORAGE_FULL = "SADA_STORAGE_FULL";
    private static final String CAPACITY_PENDING = "SADA_CAPACITY_PENDING";
    private static WeakReference<RecitationDownloadsPlugin> current = new WeakReference<>(null);
    private DownloadManager manager;
    private SharedPreferences recordings;
    private SQLiteOpenHelper library;
    private final ScheduledExecutorService notificationWorker = Executors.newSingleThreadScheduledExecutor();
    private static final class Batch {
        final String token = UUID.randomUUID().toString();
        final String title;
        final Set<String> keys;
        boolean preparing = true;

        Batch(String title, Set<String> keys) {
            this.title = title;
            this.keys = keys;
        }
    }
    private final Map<String, Batch> batches = new HashMap<>();

    @Override
    public void load() {
        manager = getContext().getSystemService(DownloadManager.class);
        notificationWorker.scheduleWithFixedDelay(this::publishBatchProgress, 0, 1, TimeUnit.SECONDS);
        recordings = getContext().getSharedPreferences(DOWNLOAD_PREFS, Context.MODE_PRIVATE);
        current = new WeakReference<>(this);
        library = new SQLiteOpenHelper(getContext(), "sada.db", null, 1) {
            @Override
            public void onCreate(SQLiteDatabase db) {
                db.execSQL("CREATE TABLE settings (name TEXT PRIMARY KEY, value TEXT NOT NULL)");
            }

            @Override
            public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
                throw new IllegalStateException("Unsupported Sada database version");
            }
        };
    }

    @PluginMethod
    public void readLibrary(PluginCall call) {
        try (Cursor row = library.getReadableDatabase().rawQuery(
                "SELECT value FROM settings WHERE name = ?", new String[]{"library"})) {
            JSObject result = new JSObject();
            result.put("value", row.moveToFirst() ? row.getString(0) : null);
            call.resolve(result);
        } catch (RuntimeException error) {
            call.reject("Could not open the Sada library", error);
        }
    }

    @PluginMethod
    public void writeLibrary(PluginCall call) {
        String value = call.getString("value");
        if (value == null || value.length() > 10_000_000) {
            call.reject("Invalid Sada library");
            return;
        }
        try {
            library.getWritableDatabase().execSQL(
                "INSERT OR REPLACE INTO settings (name, value) VALUES (?, ?)",
                new Object[]{"library", value});
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Could not save the Sada library", error);
        }
    }

    private static boolean validAudioSource(Uri source) {
        if (source == null || !"https".equals(source.getScheme()) || source.getUserInfo() != null
            || (source.getPort() != -1 && source.getPort() != 443)) return false;
        String host = source.getHost();
        return "download.quranicaudio.com".equalsIgnoreCase(host)
            || "audio.qurancdn.com".equalsIgnoreCase(host)
            || "verses.quran.foundation".equalsIgnoreCase(host)
            || "verses.quran.com".equalsIgnoreCase(host)
            || "audio.quran.com".equalsIgnoreCase(host);
    }

    static long downloadSpace(long usableBytes, long reservingBytes) {
        return Math.max(0, usableBytes - FREE_SPACE_RESERVE) - reservingBytes;
    }

    static long remainingTransferSpace(long reserved, long written) {
        return Math.max(0, reserved - written);
    }

    private String storageError(String key, File volume, long reservation) {
        long remaining = downloadSpace(volume.getUsableSpace(), reservation);
        if (remaining < 0) return STORAGE_FULL;
        for (var entry : recordings.getAll().entrySet()) {
            if (!entry.getKey().startsWith("bytes:") || !(entry.getValue() instanceof Long reserved) || reserved <= 0) continue;
            String existing = entry.getKey().substring("bytes:".length());
            if (!RecordingKey.isValid(existing) || existing.equals(key)) continue;
            remaining -= remainingTransferSpace(reserved, recordingFile(volume, existing).length());
            if (remaining < 0) return CAPACITY_PENDING;
        }
        return null;
    }

    private File recordingVolume() {
        File directory = getContext().getExternalFilesDir(Environment.DIRECTORY_MUSIC);
        if (directory == null) throw new IllegalStateException("Storage is unavailable");
        return directory;
    }

    private static File recordingFile(File directory, String key) {
        return new File(directory, DIRECTORY + "/" + key.replace(':', '-') + ".mp3");
    }

    private File recordingFile(String key) {
        return recordingFile(recordingVolume(), key);
    }

    @PluginMethod
    public synchronized void enqueue(PluginCall call) {
        String key = call.getString("key");
        String url = call.getString("url");
        Uri source = url == null ? null : Uri.parse(url);
        if (!RecordingKey.isValid(key) || url == null || url.length() > 2048 || !validAudioSource(source)) {
            call.reject("Invalid recitation download");
            return;
        }
        try {
            Batch batch = batches.get(call.getString("groupId"));
            if (batch == null || !batch.token.equals(call.getString("token"))) {
                JSObject result = new JSObject();
                result.put("cancelled", true);
                call.resolve(result);
                return;
            }
            if (!batch.keys.contains(key)) {
                call.resolve();
                return;
            }
            long previous = recordings.getLong(key, -1);
            JSObject current = previous < 0 ? null : snapshot(Collections.singletonMap(previous, key)).get(key);
            if (current != null && !"failed".equals(current.getString("state"))) {
                call.resolve();
                return;
            }
            long duration = Math.min(6L * 60 * 60_000, Math.max(0L, call.getData().optLong("durationMs", 0L)));
            long fileSize = call.getData().optLong("fileSizeBytes", 0L);
            long reservation = fileSize > 0 ? fileSize : duration > 0
                ? Math.max(2L * 1024 * 1024, duration * 32) : UNKNOWN_RECORDING_BYTES;
            File volume = recordingVolume();
            String storageError = storageError(key, volume, reservation);
            if (CAPACITY_PENDING.equals(storageError)) {
                // Refresh completed transfers before deferring this recording. DownloadManager can
                // finish a file between the progress poll and this enqueue call.
                snapshot();
                storageError = storageError(key, volume, reservation);
            }
            if (storageError != null) {
                call.reject(DEVICE_FULL, storageError);
                return;
            }
            if (previous >= 0) manager.remove(previous);
            File file = recordingFile(volume, key);
            File directory = file.getParentFile();
            if (directory == null || (!directory.isDirectory() && !directory.mkdirs())) {
                throw new IllegalStateException("Storage is unavailable");
            }
            if (file.exists() && !file.delete()) throw new IllegalStateException("Could not replace the download");
            DownloadManager.Request request = new DownloadManager.Request(source)
                .setTitle(call.getString("title", "Quran recitation"))
                .setMimeType("audio/mpeg")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_HIDDEN)
                .setDestinationInExternalFilesDir(getContext(), Environment.DIRECTORY_MUSIC,
                    DIRECTORY + "/" + file.getName());
            if (!Boolean.TRUE.equals(call.getBoolean("mobileData", false))) {
                request.setAllowedNetworkTypes(DownloadManager.Request.NETWORK_WIFI);
                request.setAllowedOverMetered(false);
            }
            long id = manager.enqueue(request);
            if (!recordings.edit().putLong(key, id).putLong("duration:" + key, duration).putLong("bytes:" + key, reservation).commit()) {
                manager.remove(id);
                throw new IllegalStateException("Could not save the download");
            }
            call.resolve();
        } catch (RuntimeException error) {
            call.reject(error instanceof IllegalStateException ? error.getMessage() : "Could not start the recitation download", error);
        }
    }

    @PluginMethod
    public synchronized void beginBatch(PluginCall call) {
        var input = call.getArray("keys");
        String groupId = call.getString("groupId");
        var keys = new LinkedHashSet<String>();
        if (groupId == null || groupId.isEmpty() || groupId.length() > 128 || input == null
            || input.length() == 0 || input.length() > MAX_BATCH_ITEMS
            || (batches.size() >= MAX_BATCHES && !batches.containsKey(groupId))) {
            call.reject("This recitation download batch exceeds the supported limits.");
            return;
        }
        try {
            for (int index = 0; index < input.length(); index++) {
                String key = input.getString(index);
                if (!RecordingKey.isValid(key)) {
                    call.reject("Invalid recitation download");
                    return;
                }
                keys.add(key);
            }
        } catch (JSONException error) {
            call.reject("Invalid recitation downloads", error);
            return;
        }
        Batch batch = new Batch(call.getString("title", "Sada downloads"), keys);
        batches.put(groupId, batch);
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") == com.getcapacitor.PermissionState.PROMPT) {
            requestPermissionForAlias("notifications", call, "notificationPermission");
        } else {
            resolveBatch(call, batch);
        }
    }

    @PermissionCallback
    private synchronized void notificationPermission(PluginCall call) {
        resolveBatch(call, batches.get(call.getString("groupId")));
    }

    private void resolveBatch(PluginCall call, Batch batch) {
        JSObject result = new JSObject();
        if (batch != null) result.put("token", batch.token);
        call.resolve(result);
    }

    @PluginMethod
    public synchronized void endBatch(PluginCall call) {
        Batch batch = batches.get(call.getString("groupId"));
        if (batch != null && batch.token.equals(call.getString("token"))) batch.preparing = false;
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        notificationWorker.shutdownNow();
    }

    private NotificationManager notifications() {
        return getContext().getSystemService(NotificationManager.class);
    }

    private synchronized void publishBatchProgress() {
        if (batches.isEmpty()) return;
        try {
            Set<String> batchKeys = new LinkedHashSet<>();
            for (Batch batch : batches.values()) batchKeys.addAll(batch.keys);
            Map<Long, String> ids = new HashMap<>();
            for (String key : batchKeys) {
                long id = recordings.getLong(key, -1);
                if (id >= 0) ids.put(id, key);
            }
            Map<String, JSObject> states = snapshot(ids);
            String batchTitle = batches.size() == 1 ? batches.values().iterator().next().title : "Sada downloads";
            boolean preparingBatch = batches.values().stream().anyMatch(batch -> batch.preparing);
            int ready = 0;
            int failed = 0;
            int active = 0;
            int waiting = 0;
            int total = batchKeys.size();
            long transferred = 0;
            long expected = 0;
            int sizesKnown = 0;
            double surahProgress = 0;
            for (String key : batchKeys) {
                JSObject entry = states.get(key);
                String state = entry == null ? "failed" : entry.getString("state");
                if ("ready".equals(state)) {
                    ready++;
                    surahProgress++;
                }
                else if ("waiting".equals(state)) waiting++;
                else if ("active".equals(state)) active++;
                else if (!preparingBatch) failed++;
                if (entry != null) {
                    long size = entry.optLong("totalBytes", 0);
                    if (size > 0) {
                        expected += size;
                        transferred += Math.min(size, entry.optLong("downloadedBytes", 0));
                        sizesKnown++;
                    }
                    surahProgress += entry.optDouble("progress", 0);
                }
            }
            boolean running = preparingBatch || active + waiting > 0;
            String message = ready + " of " + total + " surahs saved";
            if (failed > 0) message += " · " + failed + " failed";
            else if (waiting > 0 && active == 0) message += " · Waiting for network";
            else if (running && transferred > 0) message += " · " + Formatter.formatShortFileSize(getContext(), transferred) + " transferred";
            int percent = sizesKnown == total && expected > 0
                ? (int) (100.0 * transferred / expected) : (int) (100 * surahProgress / total);
            var launch = getContext().getPackageManager().getLaunchIntentForPackage(getContext().getPackageName());
            var open = launch == null ? null : PendingIntent.getActivity(getContext(), 0, launch, PendingIntent.FLAG_IMMUTABLE);
            var cancel = new Intent(getContext(), RecitationDownloadCancelReceiver.class);
            var cancelAction = running ? new Notification.Action.Builder(
                null, "Cancel all", PendingIntent.getBroadcast(getContext(), NOTIFICATION_ID,
                    cancel, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT)
            ).build() : null;
            DownloadNotifications.show(getContext(), null, NOTIFICATION_ID, batchTitle, message,
                100, percent, running, !running && failed == 0, open, cancelAction);
            if (!running) batches.clear();
        } catch (RuntimeException error) {
            // Android may temporarily make the download service or storage unavailable.
        }
    }

    @PluginMethod
    public synchronized void status(PluginCall call) {
        JSObject result = new JSObject();
        try {
            var requested = call.getArray("keys");
            if (requested == null) {
                snapshot().forEach(result::put);
            } else {
                if (requested.length() > MAX_BATCH_ITEMS) {
                    call.reject("Too many recitations requested");
                    return;
                }
                Map<Long, String> ids = new HashMap<>();
                for (int index = 0; index < requested.length(); index++) {
                    String key = requested.optString(index);
                    if (!RecordingKey.isValid(key)) continue;
                    long id = recordings.getLong(key, -1);
                    if (id >= 0) ids.put(id, key);
                }
                snapshot(ids).forEach(result::put);
            }
            call.resolve(result);
        } catch (RuntimeException error) {
            call.reject("Could not read the recitation downloads", error);
        }
    }

    private Map<String, JSObject> snapshot() {
        Map<Long, String> keys = new HashMap<>();
        recordings.getAll().forEach((key, id) -> {
            if (id instanceof Long && RecordingKey.isValid(key)) keys.put((Long) id, key);
        });
        return snapshot(keys);
    }

    private Map<String, JSObject> snapshot(Map<Long, String> keys) {
        Map<String, JSObject> states = new HashMap<>();
        if (keys.isEmpty()) return states;
        List<Long> ids = new ArrayList<>(keys.keySet());
        // Bound each query so libraries with thousands of recordings remain readable.
        for (int start = 0; start < ids.size(); start += 100) {
            long[] page = ids.subList(start, Math.min(start + 100, ids.size())).stream()
                .mapToLong(Long::longValue).toArray();
            readStatuses(keys, states, page);
        }
        return states;
    }

    private void readStatuses(Map<Long, String> keys, Map<String, JSObject> states, long[] ids) {
        try (Cursor rows = manager.query(new DownloadManager.Query().setFilterById(ids))) {
            if (rows == null) throw new IllegalStateException("Download status unavailable");
            while (rows.moveToNext()) {
                String key = keys.get(rows.getLong(rows.getColumnIndexOrThrow(DownloadManager.COLUMN_ID)));
                if (key == null) continue;
                int status = rows.getInt(rows.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                long length = rows.getLong(rows.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                long received = rows.getLong(rows.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                JSObject entry = new JSObject();
                File file = recordingFile(key);
                if (status == DownloadManager.STATUS_SUCCESSFUL && file.isFile() && file.length() > 0) {
                    if (recordings.contains("bytes:" + key)) recordings.edit().remove("bytes:" + key).apply();
                    entry.put("state", "ready");
                    entry.put("url", Uri.fromFile(file).toString());
                    entry.put("totalBytes", file.length());
                    entry.put("downloadedBytes", file.length());
                    long duration = recordingDuration(key, file);
                    if (duration > 0) entry.put("duration", duration / 1000.0);
                } else if (status == DownloadManager.STATUS_FAILED || status == DownloadManager.STATUS_SUCCESSFUL) {
                    if (recordings.getLong("bytes:" + key, -1) != 0) recordings.edit().putLong("bytes:" + key, 0).apply();
                    entry.put("state", "failed");
                    if (status == DownloadManager.STATUS_FAILED) {
                        entry.put("reason", rows.getInt(rows.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON)));
                    }
                } else {
                    entry.put("state", status == DownloadManager.STATUS_PAUSED ? "waiting" : "active");
                    if (length > 0) {
                        if (recordings.getLong("bytes:" + key, -1) != length)
                            recordings.edit().putLong("bytes:" + key, length).apply();
                        entry.put("progress", Math.min(1, (double) received / length));
                    }
                    long size = length > 0 ? length : recordings.getLong("bytes:" + key, 0);
                    if (size > 0) entry.put("totalBytes", size);
                    entry.put("downloadedBytes", Math.max(0, received));
                }
                states.put(key, entry);
            }
        }
    }

    private long recordingDuration(String key, File file) {
        String preference = "duration:" + key;
        long saved = recordings.getLong(preference, 0L);
        if (saved != 0) return saved;
        // Older downloads have no catalog duration. Read it once from the local file.
        long duration = -1;
        MediaMetadataRetriever reader = new MediaMetadataRetriever();
        try {
            reader.setDataSource(file.getAbsolutePath());
            String value = reader.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION);
            if (value != null) duration = Math.max(1L, Long.parseLong(value));
        } catch (RuntimeException ignored) {
            // A recording without readable duration can still appear in the library.
        } finally {
            try { reader.release(); }
            catch (java.io.IOException | RuntimeException ignored) {}
        }
        recordings.edit().putLong(preference, duration).apply();
        return duration;
    }

    @PluginMethod
    public synchronized void remove(PluginCall call) {
        String key = call.getString("key");
        if (!RecordingKey.isValid(key)) {
            call.reject("Invalid recording");
            return;
        }
        try {
            removeRecording(key);
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Could not remove the recitation", error);
        }
    }

    @PluginMethod
    public synchronized void pause(PluginCall call) {
        try {
            cancelAll();
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Could not pause recitation downloads", error);
        }
    }

    @PluginMethod
    public synchronized void cancelGroup(PluginCall call) {
        String groupId = call.getString("groupId");
        var input = call.getArray("keys");
        if (groupId == null || input == null) {
            call.reject("Invalid download group");
            return;
        }
        try {
            Set<String> keys = new LinkedHashSet<>();
            for (int index = 0; index < input.length(); index++) {
                String key = input.getString(index);
                if (RecordingKey.isValid(key)) keys.add(key);
            }
            Batch removed = batches.remove(groupId);
            if (removed != null) keys.addAll(removed.keys);
            if (groupId.startsWith("track:")) {
                for (Batch batch : batches.values()) batch.keys.removeAll(keys);
                batches.values().removeIf(batch -> batch.keys.isEmpty());
            } else {
                for (Batch batch : batches.values()) keys.removeAll(batch.keys);
            }
            cancelUnfinished(getContext(), keys);
            if (batches.isEmpty()) notifications().cancel(NOTIFICATION_ID);
            call.resolve();
        } catch (RuntimeException | JSONException error) {
            call.reject("Could not cancel the download", error);
        }
    }

    private synchronized void cancelAll() {
        batches.clear();
        JSObject event = new JSObject();
        notifyListeners("downloadsCancelled", event);
        cancelUnfinished(getContext(), null);
        notifications().cancel(NOTIFICATION_ID);
    }

    static void cancelFromNotification(Context context) {
        RecitationDownloadsPlugin plugin = current.get();
        if (plugin != null) plugin.cancelAll();
        else {
            cancelUnfinished(context, null);
            context.getSystemService(NotificationManager.class).cancel(NOTIFICATION_ID);
        }
    }

    private static void cancelUnfinished(Context context, Set<String> keys) {
        if (keys != null && keys.isEmpty()) return;
        var preferences = context.getSharedPreferences(DOWNLOAD_PREFS, Context.MODE_PRIVATE);
        Map<Long, String> downloads = new HashMap<>();
        preferences.getAll().forEach((key, id) -> {
            if (id instanceof Long && RecordingKey.isValid(key) && (keys == null || keys.contains(key))) downloads.put((Long) id, key);
        });
        DownloadManager manager = context.getSystemService(DownloadManager.class);
        var query = new DownloadManager.Query().setFilterByStatus(
            DownloadManager.STATUS_PENDING | DownloadManager.STATUS_RUNNING | DownloadManager.STATUS_PAUSED
        );
        try (Cursor rows = manager.query(query)) {
            if (rows == null) throw new IllegalStateException("Download status unavailable");
            var edit = preferences.edit();
            while (rows.moveToNext()) {
                long id = rows.getLong(rows.getColumnIndexOrThrow(DownloadManager.COLUMN_ID));
                String key = downloads.get(id);
                if (key != null && manager.remove(id) > 0) edit.remove(key).remove("duration:" + key).remove("bytes:" + key);
            }
            edit.apply();
        }
    }

    private void removeRecording(String key) {
        long id = recordings.getLong(key, -1);
        if (id >= 0) manager.remove(id);
        File file = recordingFile(key);
        if (file.exists() && !file.delete()) throw new IllegalStateException("Recording could not be removed");
        if (!recordings.edit().remove(key).remove("duration:" + key).remove("bytes:" + key).commit()) throw new IllegalStateException("Recording could not be removed");
    }
}
