export interface Recitation {
  id: string;
  surah: number;
  title: string;
  arabic: string;
  reciter: string;
  duration: number;
}

export const reciters = [
  'Mishary Rashid Alafasy',
  'Abdul Basit Abdus Samad',
  'Mahmoud Khalil Al-Husary',
  'Muhammad Siddiq Al-Minshawi',
  'Maher Al-Muaiqly',
];

const surahs = [
  [1, 'Al-Fatihah', 'الفاتحة', [48, 52, 56, 45, 43]],
  [18, 'Al-Kahf', 'الكهف', [1540, 1704, 1868, 1514, 1420]],
  [36, 'Ya-Sin', 'يس', [1083, 1155, 1246, 1044, 990]],
  [55, 'Ar-Rahman', 'الرحمن', [665, 731, 780, 638, 615]],
  [56, 'Al-Waqi’ah', 'الواقعة', [601, 648, 703, 581, 565]],
  [67, 'Al-Mulk', 'الملك', [522, 592, 619, 498, 476]],
  [112, 'Al-Ikhlas', 'الإخلاص', [22, 28, 32, 24, 19]],
  [113, 'Al-Falaq', 'الفلق', [28, 31, 36, 26, 23]],
  [114, 'An-Nas', 'الناس', [30, 35, 40, 27, 25]],
] as const;

export const recitations: Recitation[] = surahs.flatMap(
  ([surah, title, arabic, durations]) =>
    reciters.map((reciter, index) => ({
      id: `sample-${surah}-${index + 1}`,
      surah,
      title,
      arabic,
      reciter,
      duration: durations[index],
    }))
);

export const playlists = [
  { title: 'The last three Surahs', mark: '112–114', surahs: [112, 113, 114] },
  { title: 'Al-Kahf and Al-Mulk', mark: '18 · 67', surahs: [18, 67] },
].map(({ title, mark, surahs }) => ({
  title,
  mark,
  tracks: recitations.filter(
    (track) => track.reciter === reciters[0] && surahs.includes(track.surah)
  ),
}));

export const sampleQueue = playlists[0].tracks;

export function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
