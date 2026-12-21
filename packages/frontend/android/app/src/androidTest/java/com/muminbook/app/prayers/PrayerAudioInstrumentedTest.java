package com.muminbook.app.prayers;

import static org.junit.Assert.*;

import android.app.NotificationManager;
import android.content.ContentResolver;
import android.content.Context;
import android.net.Uri;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import com.batoulapps.adhan2.Prayer;
import com.muminbook.app.R;
import java.io.IOException;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class PrayerAudioInstrumentedTest {
    private final Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
    private final PrayerStore store = new PrayerStore(context);

    private Uri resource(int id) {
        return Uri.parse(ContentResolver.SCHEME_ANDROID_RESOURCE + "://" + context.getPackageName() + "/" + id);
    }

    private Set<String> soundIds(PrayerStore library) throws Exception {
        Set<String> result = new HashSet<>();
        for (var ids = library.sounds().keys(); ids.hasNext();) result.add(ids.next());
        return result;
    }

    @Test
    public void copiedAudioSurvivesReopeningStorageAndCanBeDeleted() throws Exception {
        Set<String> existing = soundIds(store);
        var previous = store.settings();
        store.importSound(resource(R.raw.adhan));
        var reopened = new PrayerStore(context);
        Set<String> imported = soundIds(reopened);
        imported.removeAll(existing);
        try {
            assertEquals(1, imported.size());
            String id = imported.iterator().next();
            assertTrue(reopened.soundFile(id).isFile());
            reopened.save(new PrayerSettings(previous.location(), previous.method(), previous.hanafi(),
                previous.reminderModes(), id, id, previous.phoneSound()));
            assertEquals(id, new PrayerStore(context).settings().azanSound());
            assertEquals(id, new PrayerStore(context).settings().fajrAzanSound());
            reopened.deleteSound(id);
            assertEquals(PrayerSettings.DEFAULT_AZAN, store.settings().azanSound());
            assertEquals(PrayerSettings.DEFAULT_FAJR_AZAN, store.settings().fajrAzanSound());
            assertFalse(store.soundFile(id).exists());
        } finally {
            for (String id : imported) {
                if (soundIds(store).contains(id)) store.deleteSound(id);
            }
            store.save(previous);
        }
    }

    @Test
    public void migratesGlobalSilentAndPhoneModesForEnabledPrayers() throws Exception {
        var old = new JSONObject("{\"enabled\":[\"FAJR\",\"ISHA\"],\"defaultSound\":\"silent\"}");
        var migrated = PrayerSettings.read(old);
        assertEquals(PrayerSettings.Mode.VIBRATE, migrated.modeFor(Prayer.FAJR));
        assertEquals(PrayerSettings.Mode.VIBRATE, migrated.modeFor(Prayer.ISHA));
        assertEquals(PrayerSettings.Mode.OFF, migrated.modeFor(Prayer.DHUHR));
        assertEquals(PrayerSettings.DEFAULT_AZAN, migrated.azanSound());
        assertEquals(PrayerSettings.DEFAULT_FAJR_AZAN, migrated.fajrAzanSound());
        assertEquals(PrayerSettings.SYSTEM_TONE, migrated.phoneSound());
        assertEquals(migrated, PrayerSettings.read(migrated.json()));

        old.put("defaultSound", "system-alarm");
        var phone = PrayerSettings.read(old);
        assertEquals(PrayerSettings.Mode.PHONE, phone.modeFor(Prayer.FAJR));
        assertEquals("system-alarm", phone.phoneSound());
    }

    @Test
    public void newSettingsUseTheBundledAdhanRecordings() throws Exception {
        var defaults = PrayerSettings.read(new JSONObject());
        assertEquals("adhan-makkah", defaults.azanSound());
        assertEquals("adhan-fajr-selected", defaults.fajrAzanSound());
        assertNotNull(PrayerSound.forId(defaults.azanSound()));
        assertNotNull(PrayerSound.forId(defaults.fajrAzanSound()));
    }

    @Test
    public void prayerChannelVibratesWithoutSystemAudio() {
        PrayerAlarms.ensureChannel(context);
        var channel = context.getSystemService(NotificationManager.class).getNotificationChannel(PrayerAlarms.CHANNEL);
        assertTrue(channel.shouldVibrate());
        assertNull(channel.getSound());
        assertEquals(NotificationManager.IMPORTANCE_HIGH, channel.getImportance());
    }

    @Test
    public void rejectsImagesWithoutAddingALibraryEntry() throws Exception {
        Set<String> existing = soundIds(store);
        assertThrows(IOException.class, () -> store.importSound(resource(R.mipmap.ic_launcher)));
        assertEquals(existing, soundIds(store));
    }
}
