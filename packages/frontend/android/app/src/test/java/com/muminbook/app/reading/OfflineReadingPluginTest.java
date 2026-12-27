package com.muminbook.app.reading;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class OfflineReadingPluginTest {
    @Test
    public void acceptsCompleteTimingKeysForStorageAndRemoval() {
        for (String key : new String[]{"timings:1:1:", "timings:999999999999999:114:"}) {
            assertTrue(key, OfflineReadingPlugin.validKey(key));
            assertTrue(key, OfflineReadingPlugin.validPrefix(key));
        }
    }

    @Test
    public void rejectsMalformedTimingKeysAndBroadRemovalPrefixes() {
        for (String key : new String[]{
            "timings:", "timings:1:", "timings:1:1", "timings:0:1:",
            "timings:1000000000000000:1:", "timings:1:01:", "timings:1:115:", "timings:1:1:other"
        }) {
            assertFalse(key, OfflineReadingPlugin.validKey(key));
            assertFalse(key, OfflineReadingPlugin.validPrefix(key));
        }
    }

    @Test
    public void preservesBookAndWorkspaceKeyRules() {
        assertTrue(OfflineReadingPlugin.validKey("workspace:offline-library"));
        assertTrue(OfflineReadingPlugin.validKey("edition:indopak"));
        assertTrue(OfflineReadingPlugin.validKey("book:sahih:revision%3A1:12"));
        assertTrue(OfflineReadingPlugin.validPrefix("book:sahih:revision%3A1:"));
        assertFalse(OfflineReadingPlugin.validKey("book:sahih:revision%3A1:"));
        assertFalse(OfflineReadingPlugin.validPrefix("workspace:offline-library"));
    }
}
