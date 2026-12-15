import { featuredPlaylists, recitations, type Recitation } from './catalog';
import { quranChapters } from './quranChapters';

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

export const previewRecitations: Recitation[] = recitations.map(
  ({ id, surah, title, arabic, reciter }, index) => ({
    id,
    surah,
    title,
    arabic,
    reciter,
    duration:
      sampleDurations[surah]?.[index % 5] ??
      quranChapters[surah - 1][3] * (10 + (index % 5)),
  })
);

export const sampleQueue = featuredPlaylists(previewRecitations)[0].tracks;
