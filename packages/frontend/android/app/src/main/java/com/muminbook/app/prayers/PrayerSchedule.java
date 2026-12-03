package com.muminbook.app.prayers;

import com.batoulapps.adhan2.CalculationParameters;
import com.batoulapps.adhan2.Coordinates;
import com.batoulapps.adhan2.Madhab;
import com.batoulapps.adhan2.Prayer;
import com.batoulapps.adhan2.PrayerTimes;
import com.batoulapps.adhan2.data.DateComponents;
import java.time.Instant;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.Map;
import java.util.Set;

final class PrayerSchedule {
    record Occurrence(Prayer prayer, LocalDate date, long time) {
        String key() {
            return date + ":" + prayer.name();
        }
    }

    private PrayerSchedule() {}

    static LocalDate localDate(PrayerSettings settings, long time) {
        return Instant.ofEpochMilli(time).atZone(settings.location().zoneId()).toLocalDate();
    }

    static Map<Prayer, Long> times(PrayerSettings settings, LocalDate date) {
        Map<Prayer, Long> times = new EnumMap<>(Prayer.class);
        var location = settings.location();
        var defaults = settings.method().getParameters();
        var parameters = new CalculationParameters(defaults.getFajrAngle(), defaults.getIshaAngle(),
            defaults.getIshaInterval(), defaults.getMethod(), settings.hanafi() ? Madhab.HANAFI : Madhab.SHAFI,
            defaults.getHighLatitudeRule(), defaults.getPrayerAdjustments(), defaults.getMethodAdjustments(),
            defaults.getRounding(), defaults.getShafaq());
        try {
            PrayerTimes prayers = new PrayerTimes(new Coordinates(location.latitude(), location.longitude()),
                new DateComponents(date.getYear(), date.getMonthValue(), date.getDayOfMonth()), parameters);
            for (Prayer prayer : PrayerSettings.DAILY) {
                var instant = prayers.timeForPrayer(prayer);
                if (instant != null) times.put(prayer, instant.toEpochMilliseconds());
            }
            var sunrise = prayers.timeForPrayer(Prayer.SUNRISE);
            if (sunrise != null) times.put(Prayer.SUNRISE, sunrise.toEpochMilliseconds());
        } catch (IllegalArgumentException ignored) {
            // Some polar dates have no usable solar times with the selected method.
        }
        return times;
    }

    static Occurrence next(PrayerSettings settings, long now, Set<Prayer> selected, Set<String> alreadyPlayed) {
        if (settings.location() == null || selected.isEmpty()) return null;
        LocalDate today = localDate(settings, now);
        Occurrence earliest = null;
        // Isha can fall after midnight but still belong to the preceding prayer date.
        for (int offset = -1; offset <= 2; offset++) {
            LocalDate date = today.plusDays(offset);
            for (var entry : times(settings, date).entrySet()) {
                Occurrence occurrence = new Occurrence(entry.getKey(), date, entry.getValue());
                if (selected.contains(occurrence.prayer()) && occurrence.time() > now &&
                    !alreadyPlayed.contains(occurrence.key()) && (earliest == null || occurrence.time() < earliest.time())) {
                    earliest = occurrence;
                }
            }
        }
        return earliest;
    }
}
