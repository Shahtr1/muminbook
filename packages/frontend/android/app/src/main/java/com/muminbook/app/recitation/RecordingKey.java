package com.muminbook.app.recitation;

import java.util.regex.Pattern;

public final class RecordingKey {
    private static final Pattern KEY = Pattern.compile("[1-9][0-9]{0,14}:([1-9][0-9]?|10[0-9]|11[0-4])");

    private RecordingKey() {}

    public static boolean isValid(String key) {
        return key != null && KEY.matcher(key).matches();
    }
}
