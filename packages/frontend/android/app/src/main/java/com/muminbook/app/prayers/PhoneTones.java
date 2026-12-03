package com.muminbook.app.prayers;

import android.content.Context;
import android.net.Uri;
import android.provider.MediaStore.Audio.Media;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

final class PhoneTones {
    private static final String PREFIX = "phone-tone-";
    private static final Pattern ID = Pattern.compile(PREFIX + "[0-9]{1,19}");

    private PhoneTones() {}

    static boolean isTone(String id) {
        return id != null && ID.matcher(id).matches();
    }

    static Uri uri(String id) {
        if (!isTone(id)) return null;
        return Uri.withAppendedPath(Media.INTERNAL_CONTENT_URI, id.substring(PREFIX.length()));
    }

    static Map<String, String> available(Context context) {
        Map<String, String> tones = new LinkedHashMap<>();
        String[] columns = { Media._ID, Media.TITLE };
        String selection = Media.IS_NOTIFICATION + "=1 OR " + Media.IS_ALARM + "=1 OR " + Media.IS_RINGTONE + "=1";
        try (var cursor = context.getContentResolver().query(Media.INTERNAL_CONTENT_URI,
            columns, selection, null, Media.TITLE + " COLLATE NOCASE")) {
            if (cursor != null) {
                while (cursor.moveToNext()) {
                    String label = cursor.getString(1);
                    if (label != null && !label.isBlank()) tones.put(PREFIX + cursor.getLong(0), label);
                }
            }
        } catch (SecurityException | IllegalArgumentException unavailable) {
            // Device defaults are still available if the media catalog cannot be queried.
        }
        return tones;
    }
}
