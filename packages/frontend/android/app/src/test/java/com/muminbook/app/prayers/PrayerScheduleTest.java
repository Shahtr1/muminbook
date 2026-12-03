package com.muminbook.app.prayers;

import static org.junit.Assert.*;

import com.batoulapps.adhan2.CalculationMethod;
import com.batoulapps.adhan2.Prayer;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collections;
import java.util.EnumMap;
import java.util.Set;
import org.junit.Test;

public class PrayerScheduleTest {
    private final PrayerSettings settings = new PrayerSettings(
        new PrayerSettings.Location("Delhi", 28.61, 77.21, "Asia/Kolkata"),
        CalculationMethod.KARACHI, true, testModes(),
        PrayerSettings.DEFAULT_AZAN, PrayerSettings.DEFAULT_FAJR_AZAN, PrayerSettings.SYSTEM_TONE);

    private static EnumMap<Prayer, PrayerSettings.Mode> testModes() {
        var modes = new EnumMap<Prayer, PrayerSettings.Mode>(Prayer.class);
        modes.put(Prayer.FAJR, PrayerSettings.Mode.VIBRATE);
        modes.put(Prayer.ISHA, PrayerSettings.Mode.PHONE);
        return modes;
    }

    @Test
    public void calculatesPrayerTimesAndInformationalSunriseUsingTheSelectedLocationDate() {
        long now = Instant.parse("2026-12-02T20:00:00Z").toEpochMilli();
        LocalDate local = PrayerSchedule.localDate(settings, now);
        var calculated = PrayerSchedule.times(settings, local);
        assertEquals(LocalDate.of(2026, 12, 3), local);
        assertTrue(calculated.keySet().containsAll(PrayerSettings.DAILY));
        assertTrue(calculated.get(Prayer.FAJR) < calculated.get(Prayer.SUNRISE));
        assertTrue(calculated.get(Prayer.SUNRISE) < calculated.get(Prayer.DHUHR));
        assertTrue(calculated.get(Prayer.DHUHR) < calculated.get(Prayer.ASR));
        assertTrue(calculated.get(Prayer.ASR) < calculated.get(Prayer.MAGHRIB));
        assertTrue(calculated.get(Prayer.MAGHRIB) < calculated.get(Prayer.ISHA));
    }

    @Test
    public void selectsOnlyEnabledPrayersAndDoesNotReplayAfterClockRollback() {
        long beforeFajr = Instant.parse("2026-12-02T22:00:00Z").toEpochMilli();
        var first = PrayerSchedule.next(settings, beforeFajr, settings.enabled(), Collections.emptySet());
        var next = PrayerSchedule.next(settings, beforeFajr, settings.enabled(), Set.of(first.key()));
        assertEquals(Prayer.FAJR, first.prayer());
        assertEquals(Prayer.ISHA, next.prayer());
        assertEquals(first.date(), next.date());
    }

    @Test
    public void rollsOverToTomorrowAfterTheLastReminder() {
        LocalDate today = LocalDate.of(2026, 12, 3);
        long isha = PrayerSchedule.times(settings, today).get(Prayer.ISHA);
        var next = PrayerSchedule.next(settings, isha + 1, settings.enabled(), Collections.emptySet());
        assertEquals(Prayer.FAJR, next.prayer());
        assertEquals(today.plusDays(1), next.date());
    }

    @Test
    public void disabledRemindersDoNotSchedule() {
        assertNull(PrayerSchedule.next(settings, System.currentTimeMillis(), Collections.emptySet(), Collections.emptySet()));
    }

    @Test
    public void deletingTheSelectedSoundRestoresDefault() {
        var configured = new PrayerSettings(settings.location(), settings.method(), settings.hanafi(),
            settings.reminderModes(), "custom", "custom", settings.phoneSound());
        var updated = configured.withoutSound("custom");
        assertEquals(PrayerSettings.DEFAULT_AZAN, updated.azanSound());
        assertEquals(PrayerSettings.DEFAULT_FAJR_AZAN, updated.fajrAzanSound());
        assertEquals(configured.enabled(), updated.enabled());
        assertEquals("custom", configured.azanSound());
    }

    @Test
    public void selectsFajrRecordingOnlyForFajrInAzanMode() {
        for (var prayer : PrayerSettings.DAILY) {
            String expected = prayer == Prayer.FAJR ? PrayerSettings.DEFAULT_FAJR_AZAN : PrayerSettings.DEFAULT_AZAN;
            assertEquals(expected, settings.soundFor(prayer, PrayerSettings.Mode.AZAN));
            assertEquals(PrayerSettings.SYSTEM_TONE, settings.soundFor(prayer, PrayerSettings.Mode.PHONE));
        }
    }
}
