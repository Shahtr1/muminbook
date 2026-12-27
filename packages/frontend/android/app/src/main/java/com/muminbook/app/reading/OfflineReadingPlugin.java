package com.muminbook.app.reading;

import android.content.ContentValues;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.muminbook.app.recitation.RecordingKey;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.regex.Pattern;

@CapacitorPlugin(name = "OfflineReading")
public class OfflineReadingPlugin extends Plugin {
    private static final String WORKSPACE_KEY = "workspace:offline-library";
    private static final String TIMINGS_PREFIX = "timings:";
    private static final long MAX_CACHE_BYTES = 128L * 1024 * 1024;
    private static final int MAX_ENTRY_BYTES = 8 * 1024 * 1024;
    private static final int MAX_WORKSPACE_BYTES = 256 * 1024;
    private static final String BOOK = "(?:indopak|sahih|ibn-kathir)";
    private static final Pattern ENTRY = Pattern.compile("(?:edition:" + BOOK + "|book:" + BOOK + ":[a-zA-Z0-9._!~*'()%\\-]{1,180}:[1-9][0-9]{0,3})");
    private static final Pattern PREFIX = Pattern.compile("(?:edition:" + BOOK + "|book:" + BOOK + ":(?:[a-zA-Z0-9._!~*'()%\\-]{1,180}:)?)");
    private SQLiteOpenHelper store;

    private static boolean isTimingsKey(String key) {
        return key != null && key.length() > TIMINGS_PREFIX.length()
            && key.startsWith(TIMINGS_PREFIX) && key.endsWith(":")
            && RecordingKey.isValid(key.substring(TIMINGS_PREFIX.length(), key.length() - 1));
    }

    static boolean validKey(String key) {
        return key != null && (WORKSPACE_KEY.equals(key) || ENTRY.matcher(key).matches()
            || isTimingsKey(key));
    }

    static boolean validPrefix(String prefix) {
        return prefix != null && (PREFIX.matcher(prefix).matches() || isTimingsKey(prefix));
    }

    @Override
    public void load() {
        store = new SQLiteOpenHelper(getContext(), "offline-reading.db", null, 1) {
            @Override
            public void onCreate(SQLiteDatabase db) {
                db.execSQL("CREATE TABLE reading_data (key TEXT PRIMARY KEY, data TEXT NOT NULL)");
            }

            @Override
            public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
            }
        };
    }

    @PluginMethod
    public void read(PluginCall call) {
        String key = call.getString("key");
        if (!validKey(key)) {
            call.reject("Invalid offline reading key");
            return;
        }
        try (var rows = store.getReadableDatabase().query(
            "reading_data", new String[] {"data"}, "key = ?", new String[] {key}, null, null, null
        )) {
            var result = new JSObject();
            if (rows.moveToFirst()) result.put("data", rows.getString(0));
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not read offline data", error);
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        String key = call.getString("key");
        String data = call.getString("data");
        if (!validKey(key) || data == null || data.length() > MAX_ENTRY_BYTES) {
            call.reject("Invalid offline reading entry");
            return;
        }
        try {
            int bytes = data.getBytes(StandardCharsets.UTF_8).length;
            boolean workspace = WORKSPACE_KEY.equals(key);
            if (bytes > (workspace ? MAX_WORKSPACE_BYTES : MAX_ENTRY_BYTES)) {
                call.reject("This offline reading entry is too large");
                return;
            }
            if (key.startsWith("book:") || isTimingsKey(key)) new JSONArray(data);
            else new JSONObject(data);
            var db = store.getWritableDatabase();
            db.beginTransaction();
            try {
                if (!workspace) {
                    try (var totals = db.rawQuery("SELECT COALESCE(SUM(length(CAST(data AS BLOB))), 0), "
                            + "COALESCE(SUM(CASE WHEN key = ? THEN length(CAST(data AS BLOB)) ELSE 0 END), 0) "
                            + "FROM reading_data WHERE key != ?", new String[]{key, WORKSPACE_KEY})) {
                        totals.moveToFirst();
                        long previous = totals.getLong(1);
                        if (bytes > previous && totals.getLong(0) - previous + bytes > MAX_CACHE_BYTES) {
                            call.reject("Offline reading storage is full. Remove a downloaded book to free space.");
                            return;
                        }
                    }
                }
                saveEntry(db, key, data);
                db.setTransactionSuccessful();
            } finally {
                db.endTransaction();
            }
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not save offline data", error);
        }
    }

    @PluginMethod
    public void removePrefix(PluginCall call) {
        String prefix = call.getString("prefix");
        if (!validPrefix(prefix)) {
            call.reject("Invalid offline reading prefix");
            return;
        }
        try {
            store.getWritableDatabase().delete(
                "reading_data", "substr(key, 1, length(?)) = ?", new String[] {prefix, prefix}
            );
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not remove offline data", error);
        }
    }

    @PluginMethod
    public void removeBook(PluginCall call) {
        String source = call.getString("source");
        String workspace = call.getString("workspace");
        if (!"ibn-kathir".equals(source) || workspace == null || workspace.length() > MAX_WORKSPACE_BYTES
                || workspace.getBytes(StandardCharsets.UTF_8).length > MAX_WORKSPACE_BYTES) {
            call.reject("This book cannot be removed");
            return;
        }
        try {
            new JSONObject(workspace);
            var db = store.getWritableDatabase();
            db.beginTransaction();
            try {
                db.delete("reading_data", "key = ?", new String[] {"edition:" + source});
                String prefix = "book:" + source + ":";
                db.delete("reading_data", "substr(key, 1, length(?)) = ?", new String[] {prefix, prefix});
                saveEntry(db, WORKSPACE_KEY, workspace);
                db.setTransactionSuccessful();
            } finally {
                db.endTransaction();
            }
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not remove this book", error);
        }
    }

    private static void saveEntry(SQLiteDatabase db, String key, String data) {
        var row = new ContentValues();
        row.put("key", key);
        row.put("data", data);
        db.replaceOrThrow("reading_data", null, row);
    }
}
