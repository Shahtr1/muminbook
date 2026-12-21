import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';

export type Prayer = 'FAJR' | 'DHUHR' | 'ASR' | 'MAGHRIB' | 'ISHA';
export type ReminderMode = 'AZAN' | 'PHONE' | 'VIBRATE' | 'OFF';

export interface PrayerLocation {
  label: string;
  latitude: number;
  longitude: number;
  zone: string;
}

export interface PrayerSettings {
  location: PrayerLocation | null;
  method: string;
  hanafi: boolean;
  reminderModes: Partial<Record<Prayer, ReminderMode>>;
  azanSound: string;
  fajrAzanSound: string;
  phoneSound: string;
}

export interface PrayerSound {
  id: string;
  label: string;
  group: 'azan' | 'phone' | 'silent' | 'imported';
}

export interface PrayerState {
  settings: PrayerSettings;
  sounds: PrayerSound[];
  times: Partial<Record<Prayer | 'SUNRISE', number>>;
  nextPrayer: { name: Prayer; time: number } | null;
  notificationsAllowed: boolean;
  exactAlarmsAllowed: boolean;
  scheduleAvailable: boolean;
  previewingSound?: string;
}

interface PrayerPlugin {
  getState(): Promise<PrayerState>;
  saveSettings(input: { settings: PrayerSettings }): Promise<PrayerState>;
  requestNotifications(): Promise<void>;
  openNotificationSettings(): Promise<void>;
  openAlarmSettings(): Promise<void>;
  importSound(): Promise<{ cancelled?: boolean; state?: PrayerState }>;
  deleteSound(input: { id: string }): Promise<PrayerState>;
  previewSound(input: { id: string }): Promise<void>;
  stopPreview(): Promise<void>;
  setRingingAppearance(input: {
    mode: 'light' | 'dark' | 'system';
  }): Promise<void>;
  addListener(
    event: 'previewEnded',
    listener: (event?: { failed?: boolean }) => void
  ): Promise<PluginListenerHandle>;
}

export const Prayers = registerPlugin<PrayerPlugin>('MuminbookPrayers');

export const prayerNames = {
  FAJR: 'Fajr',
  DHUHR: 'Dhuhr',
  ASR: 'Asr',
  MAGHRIB: 'Maghrib',
  ISHA: 'Isha',
};

export const calculationMethods = {
  NORTH_AMERICA: 'ISNA (North America)',
  MUSLIM_WORLD_LEAGUE: 'Muslim World League',
  KARACHI: 'University of Islamic Sciences, Karachi',
  UMM_AL_QURA: 'Umm al-Qura, Makkah',
  EGYPTIAN: 'Egyptian General Authority of Survey',
  SINGAPORE: 'Singapore',
  TURKEY: 'Türkiye',
};

export const cities: PrayerLocation[] = [
  {
    label: 'Delhi',
    latitude: 28.61,
    longitude: 77.21,
    zone: 'Asia/Kolkata',
  },
  {
    label: 'Mumbai',
    latitude: 19.08,
    longitude: 72.88,
    zone: 'Asia/Kolkata',
  },
  {
    label: 'Bengaluru',
    latitude: 12.97,
    longitude: 77.59,
    zone: 'Asia/Kolkata',
  },
  {
    label: 'Dhaka',
    latitude: 23.81,
    longitude: 90.41,
    zone: 'Asia/Dhaka',
  },
  {
    label: 'Karachi',
    latitude: 24.86,
    longitude: 67.01,
    zone: 'Asia/Karachi',
  },
  {
    label: 'Makkah',
    latitude: 21.43,
    longitude: 39.83,
    zone: 'Asia/Riyadh',
  },
  {
    label: 'Dubai',
    latitude: 25.2,
    longitude: 55.27,
    zone: 'Asia/Dubai',
  },
  {
    label: 'Cairo',
    latitude: 30.04,
    longitude: 31.24,
    zone: 'Africa/Cairo',
  },
  {
    label: 'Istanbul',
    latitude: 41.01,
    longitude: 28.98,
    zone: 'Europe/Istanbul',
  },
  {
    label: 'London',
    latitude: 51.51,
    longitude: -0.13,
    zone: 'Europe/London',
  },
  {
    label: 'New York',
    latitude: 40.71,
    longitude: -74.01,
    zone: 'America/New_York',
  },
  {
    label: 'Singapore',
    latitude: 1.35,
    longitude: 103.82,
    zone: 'Asia/Singapore',
  },
  {
    label: 'Jakarta',
    latitude: -6.21,
    longitude: 106.85,
    zone: 'Asia/Jakarta',
  },
];

export function prayerTimeLabel(time: number | undefined, zone?: string) {
  if (time === undefined || !Number.isFinite(time)) return 'Unavailable';
  return new Intl.DateTimeFormat(undefined, {
    timeStyle: 'short',
    timeZone: zone || undefined,
  }).format(time);
}
