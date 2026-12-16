// Quran Foundation chapter-reciter catalog, verified December 15, 2026.
// Keep the original IDs for recording sets already saved in user preferences.
export const quranRecordingSets = {
  'qf-1': { providerId: 1, name: 'Abdul Basit Abdus Samad', style: 'Mujawwad' },
  'abdul-basit-murattal': {
    providerId: 2,
    name: 'Abdul Basit Abdus Samad',
    style: 'Murattal',
  },
  'qf-158': {
    providerId: 158,
    name: 'Abdullah Ali Jabir',
    style: 'Murattal',
    beta: true,
  },
  'qf-175': {
    providerId: 175,
    name: 'Abdullah Hamad Abu Sharida',
    style: 'Murattal',
    beta: true,
  },
  'qf-3': { providerId: 3, name: 'Abdur-Rahman as-Sudais', style: 'Murattal' },
  'qf-4': { providerId: 4, name: 'Abu Bakr al-Shatri', style: 'Murattal' },
  'qf-176': {
    providerId: 176,
    name: 'Ahmed Abdelhamid Tahoun',
    style: 'Murattal',
    beta: true,
  },
  'qf-19': {
    providerId: 19,
    name: 'Ahmed ibn Ali al-Ajmy',
    style: 'Murattal',
    beta: true,
  },
  'qf-160': {
    providerId: 160,
    name: 'Bandar Baleela',
    style: 'Murattal',
    beta: true,
  },
  'qf-5': { providerId: 5, name: 'Hani ar-Rifai', style: 'Murattal' },
  'qf-161': { providerId: 161, name: 'Khalifah Al Tunaiji', style: 'Murattal' },
  'al-muaiqly-murattal': {
    providerId: 159,
    name: 'Maher Al-Muaiqly',
    style: 'Murattal',
    beta: true,
  },
  'al-husary-murattal': {
    providerId: 6,
    name: 'Mahmoud Khalil Al-Husary',
    style: 'Murattal',
  },
  'qf-12': {
    providerId: 12,
    name: 'Mahmoud Khalil Al-Husary',
    style: 'Muallim',
  },
  'alafasy-murattal': {
    providerId: 7,
    name: 'Mishary Rashid Alafasy',
    style: 'Murattal',
  },
  'qf-173': {
    providerId: 173,
    name: 'Mishary Rashid Alafasy',
    style: 'Murattal streaming',
  },
  'al-minshawi-murattal': {
    providerId: 9,
    name: 'Muhammad Siddiq Al-Minshawi',
    style: 'Murattal',
  },
  'qf-168': {
    providerId: 168,
    name: 'Muhammad Siddiq Al-Minshawi',
    style: 'Kids repeat',
  },
  'qf-13': { providerId: 13, name: 'Saad al-Ghamdi', style: 'Murattal' },
  'qf-10': { providerId: 10, name: 'Saud ash-Shuraym', style: 'Murattal' },
  'qf-174': {
    providerId: 174,
    name: 'Yasser ad-Dussary',
    style: 'Murattal',
    beta: true,
  },
} as const;

export type QuranRecordingSetId = keyof typeof quranRecordingSets;
export const defaultQuranRecordingSetId: QuranRecordingSetId =
  'alafasy-murattal';
