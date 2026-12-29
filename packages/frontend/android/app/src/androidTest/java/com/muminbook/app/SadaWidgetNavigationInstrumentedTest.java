package com.muminbook.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;

import android.content.Intent;
import androidx.test.core.app.ApplicationProvider;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class SadaWidgetNavigationInstrumentedTest {
    @Test
    public void onlyAStagedControlCanResumePlaybackAndOnlyOnce() {
        var context = ApplicationProvider.getApplicationContext();
        var control = WidgetNavigationPlugin.openSadaControl(context, "next", "sada", "7:1");
        var replay = new Intent(control);
        var external = WidgetNavigationPlugin.open(context, WidgetNavigationPlugin.OPEN_SADA_WIDGET)
            .putExtra("control", "next")
            .putExtra("sessionId", "sada")
            .putExtra("recordingId", "7:1");

        var externalDestination = WidgetNavigationPlugin.takeDestination(external);
        assertEquals("sada-widget", externalDestination.optString("destination"));
        assertFalse(externalDestination.has("control"));

        var destination = WidgetNavigationPlugin.takeDestination(control);
        assertEquals("sada-widget", destination.optString("destination"));
        assertEquals("next", destination.optString("control"));
        assertEquals("sada", destination.optString("sessionId"));
        assertEquals("7:1", destination.optString("recordingId"));
        assertNull(WidgetNavigationPlugin.takeDestination(control));
        assertFalse(WidgetNavigationPlugin.takeDestination(replay).has("control"));
    }
}
