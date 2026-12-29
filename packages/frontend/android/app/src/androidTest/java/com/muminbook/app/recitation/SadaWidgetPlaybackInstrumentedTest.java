package com.muminbook.app.recitation;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.os.Bundle;
import androidx.test.core.app.ApplicationProvider;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class SadaWidgetPlaybackInstrumentedTest {
    @Test
    public void remembersTheRecitationAndProgressAfterLiveControlsAreGone() {
        var context = ApplicationProvider.getApplicationContext();
        var state = new Bundle();
        state.putString("sessionId", "sada");
        state.putString("recordingId", "7:1");
        state.putString("title", "Al-Fatihah");
        state.putString("artist", "Mishary Rashid Alafasy");
        state.putString("status", "playing");
        state.putLong("position", 18_000);
        state.putLong("duration", 72_000);
        state.putBoolean("canGoNext", true);
        state.putString("url", "https://example.test/temporary-audio");
        SadaWidgetPlayback.save(context, state);
        try {
            SadaWidgetPlayback.forget(context, "sada", "7:2");
            var remembered = RecitationMediaService.widgetState(context);
            assertEquals("7:1", remembered.getString("recordingId"));
            assertEquals("Al-Fatihah", remembered.getString("title"));
            assertEquals("paused", remembered.getString("status"));
            assertEquals(250, SadaWidget.progress(remembered));
            assertTrue(remembered.getBoolean("canGoNext"));
            assertFalse(remembered.containsKey("url"));
            assertFalse(RecitationMediaService.widgetControl(context, "toggle"));
        } finally {
            SadaWidgetPlayback.forget(context, "sada", "7:1");
        }
        assertNull(SadaWidgetPlayback.read(context));
    }
}
