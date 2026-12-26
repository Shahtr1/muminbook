package com.muminbook.app.reading;

import android.content.ContentValues;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "OfflineReading")
public class OfflineReadingPlugin extends Plugin {
    private SQLiteOpenHelper store;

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
        if (key == null || key.isEmpty()) {
            call.reject("A storage key is required");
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
        if (key == null || key.isEmpty() || data == null) {
            call.reject("A storage key and data are required");
            return;
        }
        try {
            var row = new ContentValues();
            row.put("key", key);
            row.put("data", data);
            store.getWritableDatabase().replaceOrThrow("reading_data", null, row);
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not save offline data", error);
        }
    }

    @PluginMethod
    public void removePrefix(PluginCall call) {
        String prefix = call.getString("prefix");
        if (prefix == null || prefix.isEmpty()) {
            call.reject("A storage prefix is required");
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
        if (!"ibn-kathir".equals(source) || workspace == null) {
            call.reject("This book cannot be removed");
            return;
        }
        try {
            var db = store.getWritableDatabase();
            db.beginTransaction();
            try {
                db.delete("reading_data", "key = ?", new String[] {"edition:" + source});
                String prefix = "book:" + source + ":";
                db.delete("reading_data", "substr(key, 1, length(?)) = ?", new String[] {prefix, prefix});
                var row = new ContentValues();
                row.put("key", "workspace:offline-library");
                row.put("data", workspace);
                db.replaceOrThrow("reading_data", null, row);
                db.setTransactionSuccessful();
            } finally {
                db.endTransaction();
            }
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not remove this book", error);
        }
    }
}
