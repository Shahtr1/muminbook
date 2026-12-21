package com.muminbook.app.prayers;

import com.batoulapps.adhan2.CalculationMethod;
import com.batoulapps.adhan2.Prayer;
import java.time.ZoneId;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Set;
import org.json.JSONException;
import org.json.JSONObject;

record PrayerSettings(
    Location location,
    CalculationMethod method,
    boolean hanafi,
    EnumMap<Prayer, Mode> reminderModes,
    String azanSound,
    String fajrAzanSound,
    String phoneSound
) {
    static final Set<Prayer> DAILY = EnumSet.of(Prayer.FAJR, Prayer.DHUHR, Prayer.ASR, Prayer.MAGHRIB, Prayer.ISHA);
    static final String DEFAULT_AZAN = PrayerSound.ADHAN_MAKKAH.id;
    static final String DEFAULT_FAJR_AZAN = PrayerSound.ADHAN_FAJR_SELECTED.id;
    static final String SYSTEM_TONE = PrayerSound.NOTIFICATION.id;

    enum Mode { OFF, AZAN, PHONE, VIBRATE }

    record Location(String label, double latitude, double longitude, String zone) {
        ZoneId zoneId() {
            return zone.isEmpty() ? ZoneId.systemDefault() : ZoneId.of(zone);
        }
    }

    static PrayerSettings read(JSONObject data) throws JSONException {
        JSONObject position = data.optJSONObject("location");
        Location location = null;
        if (position != null) {
            double latitude = position.getDouble("latitude");
            double longitude = position.getDouble("longitude");
            if (!Double.isFinite(latitude) || Math.abs(latitude) > 90 || !Double.isFinite(longitude) || Math.abs(longitude) > 180) {
                throw new JSONException("Invalid coordinates");
            }
            location = new Location(position.getString("label"), latitude, longitude, position.getString("zone"));
            location.zoneId();
        }
        var modes = new EnumMap<Prayer, Mode>(Prayer.class);
        var configured = data.optJSONObject("reminderModes");
        String legacySound = data.optString("defaultSound", DEFAULT_AZAN);
        Mode legacyMode = PrayerSound.SILENT.id.equals(legacySound) ? Mode.VIBRATE
            : isPhoneSound(legacySound) ? Mode.PHONE : Mode.AZAN;
        var legacyEnabled = data.optJSONArray("enabled");
        for (Prayer prayer : DAILY) {
            if (configured != null) {
                Mode mode = Mode.valueOf(configured.optString(prayer.name(), Mode.OFF.name()));
                if (mode != Mode.OFF) modes.put(prayer, mode);
            } else if (legacyEnabled != null) {
                for (int i = 0; i < legacyEnabled.length(); i++) {
                    if (prayer.name().equals(legacyEnabled.optString(i))) modes.put(prayer, legacyMode);
                }
            }
        }
        return new PrayerSettings(location, CalculationMethod.valueOf(data.optString("method", "NORTH_AMERICA")),
            data.optBoolean("hanafi"), modes,
            data.optString("azanSound", legacyMode == Mode.AZAN ? legacySound : DEFAULT_AZAN),
            data.optString("fajrAzanSound", DEFAULT_FAJR_AZAN),
            data.optString("phoneSound", legacyMode == Mode.PHONE ? legacySound : SYSTEM_TONE));
    }

    static boolean isPhoneSound(String id) {
        var sound = PrayerSound.forId(id);
        return PhoneTones.isTone(id) || (sound != null && sound.ringtoneType != 0);
    }

    Mode modeFor(Prayer prayer) {
        return reminderModes.getOrDefault(prayer, Mode.OFF);
    }

    Set<Prayer> enabled() {
        return reminderModes.keySet();
    }

    String soundFor(Prayer prayer, Mode mode) {
        if (mode == Mode.PHONE) return phoneSound;
        return prayer == Prayer.FAJR ? fajrAzanSound : azanSound;
    }

    JSONObject json() throws JSONException {
        JSONObject position = location == null ? null : new JSONObject()
            .put("label", location.label()).put("latitude", location.latitude())
            .put("longitude", location.longitude()).put("zone", location.zone());
        JSONObject modes = new JSONObject();
        for (var entry : reminderModes.entrySet()) modes.put(entry.getKey().name(), entry.getValue().name());
        return new JSONObject().put("location", position == null ? JSONObject.NULL : position)
            .put("method", method.name()).put("hanafi", hanafi).put("reminderModes", modes)
            .put("azanSound", azanSound).put("fajrAzanSound", fajrAzanSound).put("phoneSound", phoneSound);
    }

    PrayerSettings withoutSound(String id) {
        return new PrayerSettings(location, method, hanafi, reminderModes,
            id.equals(azanSound) ? DEFAULT_AZAN : azanSound,
            id.equals(fajrAzanSound) ? DEFAULT_FAJR_AZAN : fajrAzanSound, phoneSound);
    }
}
