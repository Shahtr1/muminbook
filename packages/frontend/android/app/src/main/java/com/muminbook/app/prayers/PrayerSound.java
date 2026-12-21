package com.muminbook.app.prayers;

import android.media.RingtoneManager;
import com.muminbook.app.R;

enum PrayerSound {
    ADHAN_MAKKAH("adhan-makkah", "Makkah Adhan", "azan", R.raw.adhan_makkah, 0),
    ADHAN("adhan", "Azan 1", "azan", R.raw.adhan, 0),
    ADHAN_AAQIB("adhan-aaqib", "Aaqib Azeez", "azan", R.raw.adhan_aaqib, 0),
    ADHAN_MAAHUR("adhan-maahur", "Maahur, Iran", "azan", R.raw.adhan_maahur, 0),
    ADHAN_NIGERIA("adhan-nigeria", "Nigeria", "azan", R.raw.adhan_nigeria, 0),
    ADHAN_FAJR_SELECTED("adhan-fajr-selected", "Fajr Adhan", "fajr", R.raw.adhan_fajr_selected, 0),
    ADHAN_FAJR("adhan-fajr", "Malmö Mosque", "fajr", R.raw.adhan_fajr, 0),
    NOTIFICATION("system", "Phone notification", "phone", 0, RingtoneManager.TYPE_NOTIFICATION),
    ALARM("system-alarm", "Phone alarm", "phone", 0, RingtoneManager.TYPE_ALARM),
    RINGTONE("system-ringtone", "Phone ringtone", "phone", 0, RingtoneManager.TYPE_RINGTONE),
    SILENT("silent", "Silent", "silent", 0, 0);

    final String id;
    final String label;
    final String group;
    final int resourceId;
    final int ringtoneType;

    PrayerSound(String id, String label, String group, int resourceId, int ringtoneType) {
        this.id = id;
        this.label = label;
        this.group = group;
        this.resourceId = resourceId;
        this.ringtoneType = ringtoneType;
    }

    static PrayerSound forId(String id) {
        for (PrayerSound sound : values()) {
            if (sound.id.equals(id)) return sound;
        }
        return null;
    }
}
