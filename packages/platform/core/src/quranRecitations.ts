export const quranRecordingSets = {
  'alafasy-murattal': { providerId: 7, name: 'Mishary Rashid Alafasy' },
  'abdul-basit-murattal': { providerId: 2, name: 'Abdul Basit Abdus Samad' },
  'al-husary-murattal': { providerId: 6, name: 'Mahmoud Khalil Al-Husary' },
  'al-minshawi-murattal': {
    providerId: 9,
    name: 'Muhammad Siddiq Al-Minshawi',
  },
  'al-muaiqly-murattal': { providerId: 159, name: 'Maher Al-Muaiqly' },
} as const;

export type QuranRecordingSetId = keyof typeof quranRecordingSets;
export const defaultQuranRecordingSetId: QuranRecordingSetId =
  'alafasy-murattal';
