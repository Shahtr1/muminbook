import { featuredPlaylists, type Recitation } from './library/catalog';
import { quranChapters } from './library/quranChapters';

const sampleDurations: Partial<Record<number, readonly number[]>> = {
  1: [48, 52, 56, 45, 43],
  18: [1540, 1704, 1868, 1514, 1420],
  36: [1083, 1155, 1246, 1044, 990],
  55: [665, 731, 780, 638, 615],
  56: [601, 648, 703, 581, 565],
  67: [522, 592, 619, 498, 476],
  112: [22, 28, 32, 24, 19],
  113: [28, 31, 36, 26, 23],
  114: [30, 35, 40, 27, 25],
};

const sampleReciters = [
  'Mishary Rashid Alafasy',
  'Abdul Basit Abdus Samad',
  'Mahmoud Khalil Al-Husary',
  'Muhammad Siddiq Al-Minshawi',
  'Maher Al-Muaiqly',
];

export const previewRecitations: Recitation[] = quranChapters.flatMap(
  ([surah, title, arabic, ayat]) =>
    sampleReciters.map((reciter, index) => ({
      id: `preview-${surah}-${index + 1}`,
      surah,
      title,
      arabic,
      reciter,
      duration: sampleDurations[surah]?.[index] ?? ayat * (10 + index),
    }))
);

export const sampleQueue = featuredPlaylists(previewRecitations)[0].tracks;
