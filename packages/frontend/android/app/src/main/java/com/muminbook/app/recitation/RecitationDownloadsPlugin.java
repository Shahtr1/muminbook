package com.muminbook.app.recitation;

import android.Manifest;
import android.app.DownloadManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import android.net.Uri;
import android.os.Environment;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.json.JSONException;

@CapacitorPlugin(name = "RecitationDownloads", permissions = {
    @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
})
public class RecitationDownloadsPlugin extends Plugin {
    private static final String DIRECTORY = "sada";
    private static final String CHANNEL = "sada_downloads";
    private static final int NOTIFICATION_ID = 4061;
    private DownloadManager manager;
    private SharedPreferences recordings;
    private SQLiteOpenHelper library;
    private final ScheduledExecutorService notificationWorker = Executors.newSingleThreadScheduledExecutor();
    private List<String> batchKeys = Collections.emptyList();
    private String batchTitle = "";
    private boolean preparingBatch;

    @Override
    public void load() {
        manager = getContext().getSystemService(DownloadManager.class);
        notifications().createNotificationChannel(new NotificationChannel(
            CHANNEL, "Sada downloads", NotificationManager.IMPORTANCE_LOW
        ));
        notificationWorker.scheduleWithFixedDelay(this::publishBatchProgress, 0, 1, TimeUnit.SECONDS);
        recordings = getContext().getSharedPreferences("sada-downloads", Context.MODE_PRIVATE);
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

    private static boolean validKey(String key) {
        return key != null && key.matches("[1-9][0-9]{0,14}:[1-9][0-9]{0,2}");
    }

    private File recordingFile(String key) {
        File directory = getContext().getExternalFilesDir(Environment.DIRECTORY_MUSIC);
        if (directory == null) throw new IllegalStateException("Storage is unavailable");
        return new File(directory, DIRECTORY + "/" + key.replace(':', '-') + ".mp3");
    }

    @PluginMethod
    public synchronized void enqueue(PluginCall call) {
        String key = call.getString("key");
        String url = call.getString("url");
        Uri source = url == null ? null : Uri.parse(url);
        if (!validKey(key) || source == null || !"https".equals(source.getScheme()) || source.getHost() == null) {
            call.reject("Invalid recitation download");
            return;
        }
        try {
            long previous = recordings.getLong(key, -1);
            JSObject current = previous < 0 ? null : snapshot(Collections.singletonMap(previous, key)).get(key);
            if (current != null && !"failed".equals(current.getString("state"))) {
                call.resolve();
                return;
            }
            if (previous >= 0) manager.remove(previous);
            File file = recordingFile(key);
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
            if (!recordings.edit().putLong(key, id).commit()) {
                manager.remove(id);
                throw new IllegalStateException("Could not save the download");
            }
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Could not start the recitation download", error);
        }
    }

    @PluginMethod
    public synchronized void beginBatch(PluginCall call) {
        var input = call.getArray("keys");
        var keys = new LinkedHashSet<String>();
        if (input == null || input.length() == 0) {
            call.reject("Missing recitation downloads");
            return;
        }
        try {
            for (int index = 0; index < input.length(); index++) {
                String key = input.getString(index);
                if (!validKey(key)) {
                    call.reject("Invalid recitation download");
                    return;
                }
                keys.add(key);
            }
        } catch (JSONException error) {
            call.reject("Invalid recitation downloads", error);
            return;
        }
        // Keep in-flight transfers in the aggregate when another group is added.
        boolean hasPreviousBatch = !batchKeys.isEmpty();
        keys.addAll(batchKeys);
        batchKeys = new ArrayList<>(keys);
        batchTitle = hasPreviousBatch ? "Sada downloads" : call.getString("title", "Sada downloads");
        preparingBatch = true;
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") == com.getcapacitor.PermissionState.PROMPT) {
            requestPermissionForAlias("notifications", call, "notificationPermission");
        } else {
            call.resolve();
        }
    }

    @PermissionCallback
    private void notificationPermission(PluginCall call) {
        call.resolve();
    }

    @PluginMethod
    public synchronized void endBatch(PluginCall call) {
        preparingBatch = false;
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
        if (batchKeys.isEmpty()) return;
        try {
            Map<String, JSObject> states = snapshot();
            int ready = 0;
            int failed = 0;
            int active = 0;
            int waiting = 0;
            int total = batchKeys.size();
            for (String key : batchKeys) {
                JSObject entry = states.get(key);
                String state = entry == null ? "failed" : entry.getString("state");
                if ("ready".equals(state)) ready++;
                else if ("waiting".equals(state)) waiting++;
                else if ("active".equals(state)) active++;
                else if (!preparingBatch) failed++;
            }
            boolean running = preparingBatch || active + waiting > 0;
            String message = ready + " of " + total + " surahs saved";
            if (failed > 0) message += " · " + failed + " failed";
            else if (waiting > 0 && active == 0 && !preparingBatch) message += " · Waiting for network";
            if (notifications().areNotificationsEnabled()) {
                Notification.Builder notification = new Notification.Builder(getContext(), CHANNEL)
                    .setSmallIcon(!running && failed == 0 ? android.R.drawable.stat_sys_download_done : android.R.drawable.stat_sys_download)
                    .setContentTitle(batchTitle)
                    .setContentText(message)
                    .setStyle(new Notification.BigTextStyle().bigText(message))
                    .setOnlyAlertOnce(true)
                    .setOngoing(running)
                    .setAutoCancel(!running);
                var launch = getContext().getPackageManager().getLaunchIntentForPackage(getContext().getPackageName());
                if (launch != null) notification.setContentIntent(PendingIntent.getActivity(
                    getContext(), 0, launch, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT
                ));
                if (running) notification.setProgress(total, ready, false);
                notifications().notify(NOTIFICATION_ID, notification.build());
            }
            if (!running) batchKeys = Collections.emptyList();
        } catch (RuntimeException error) {
            // Android may temporarily make the download service or storage unavailable.
        }
    }

    @PluginMethod
    public synchronized void status(PluginCall call) {
        JSObject result = new JSObject();
        try {
            snapshot().forEach(result::put);
            call.resolve(result);
        } catch (RuntimeException error) {
            call.reject("Could not read the recitation downloads", error);
        }
    }

    private Map<String, JSObject> snapshot() {
        Map<Long, String> keys = new HashMap<>();
        recordings.getAll().forEach((key, id) -> {
            if (id instanceof Long && validKey(key)) keys.put((Long) id, key);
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
                    entry.put("state", "ready");
                    entry.put("url", Uri.fromFile(file).toString());
                } else if (status == DownloadManager.STATUS_FAILED || status == DownloadManager.STATUS_SUCCESSFUL) {
                    entry.put("state", "failed");
                } else {
                    entry.put("state", status == DownloadManager.STATUS_PAUSED ? "waiting" : "active");
                    if (length > 0) entry.put("progress", Math.min(1, (double) received / length));
                }
                states.put(key, entry);
            }
        }
    }

    @PluginMethod
    public synchronized void remove(PluginCall call) {
        String key = call.getString("key");
        if (!validKey(key)) {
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
            batchKeys = Collections.emptyList();
            preparingBatch = false;
            notifications().cancel(NOTIFICATION_ID);
            snapshot().forEach((key, entry) -> {
                String state = entry.getString("state");
                if ("active".equals(state) || "waiting".equals(state)) removeRecording(key);
            });
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Could not pause recitation downloads", error);
        }
    }

    private void removeRecording(String key) {
        long id = recordings.getLong(key, -1);
        if (id >= 0) manager.remove(id);
        File file = recordingFile(key);
        if (file.exists() && !file.delete()) throw new IllegalStateException("Recording could not be removed");
        if (!recordings.edit().remove(key).commit()) throw new IllegalStateException("Recording could not be removed");
    }
}
