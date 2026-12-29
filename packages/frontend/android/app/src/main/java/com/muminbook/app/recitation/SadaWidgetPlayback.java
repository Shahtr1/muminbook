package com.muminbook.app.recitation;

import android.content.Context;
import android.os.Bundle;

final class SadaWidgetPlayback {
    private static final String STORE = "sada-widget-playback";

    static void save(Context context, Bundle state) {
        String session = state.getString("sessionId", "");
        String recording = state.getString("recordingId", "");
        if (session.isEmpty() || recording.isEmpty()) return;
        context.getSharedPreferences(STORE, Context.MODE_PRIVATE).edit()
            .putString("sessionId", session)
            .putString("recordingId", recording)
            .putString("title", state.getString("title"))
            .putString("artist", state.getString("artist"))
            .putLong("position", state.getLong("position"))
            .putLong("duration", state.getLong("duration"))
            .putBoolean("canGoNext", state.getBoolean("canGoNext"))
            .apply();
    }

    static Bundle read(Context context) {
        var prefs = context.getSharedPreferences(STORE, Context.MODE_PRIVATE);
        String session = prefs.getString("sessionId", "");
        String recording = prefs.getString("recordingId", "");
        if (session.isEmpty() || recording.isEmpty()) return null;
        var state = new Bundle();
        state.putString("sessionId", session);
        state.putString("recordingId", recording);
        state.putString("title", prefs.getString("title", ""));
        state.putString("artist", prefs.getString("artist", ""));
        state.putString("status", "paused");
        state.putLong("position", prefs.getLong("position", 0));
        state.putLong("duration", prefs.getLong("duration", 0));
        state.putBoolean("canGoNext", prefs.getBoolean("canGoNext", false));
        return state;
    }

    static void forget(Context context, String session, String recording) {
        var prefs = context.getSharedPreferences(STORE, Context.MODE_PRIVATE);
        if (session.equals(prefs.getString("sessionId", "")) &&
            recording.equals(prefs.getString("recordingId", ""))) {
            prefs.edit().clear().apply();
            SadaWidget.refresh(context);
        }
    }
}
