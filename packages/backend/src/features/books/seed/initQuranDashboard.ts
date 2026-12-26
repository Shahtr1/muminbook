import {
  quranDashboardCatalog,
  QuranDashboardModel,
} from '../models/quran-dashboard.model.js';

const ayat = [
  [2, 153],
  [13, 28],
  [20, 114],
  [29, 69],
  [39, 53],
  [65, 3],
  [93, 5],
  [94, 5, 6],
  [103, 1, 3],
];

// The union of the passages indexed by Quran.com's topic, Rabbana, and short dua lists.
// Wording and corrections come from the existing edition sync.
const duas = [
  [1, 1, 7],
  [2, 127, 128],
  [2, 201],
  [2, 250],
  [2, 285],
  [2, 286],
  [3, 8, 9],
  [3, 16],
  [3, 191, 194],
  [5, 83, 84],
  [7, 23],
  [7, 89],
  [7, 126],
  [10, 85, 86],
  [14, 37, 38],
  [14, 40, 41],
  [18, 10],
  [20, 114],
  [21, 87],
  [23, 118],
  [25, 65, 66],
  [25, 74],
  [28, 24],
  [37, 100],
  [40, 7, 9],
  [59, 10],
  [60, 4, 5],
  [66, 8],
];

export async function initQuranDashboard() {
  const entries = (rows: number[][]) =>
    rows.map(([surah, firstAyah, lastAyah = firstAyah]) => ({
      surah,
      firstAyah,
      lastAyah,
    }));
  await QuranDashboardModel.updateOne(
    { _id: quranDashboardCatalog },
    {
      $set: {
        ayat: entries(ayat),
        duas: entries(duas),
        duaSources: [
          'https://quran.com/duas/topics',
          'https://quran.com/duas/rabbana',
          'https://quran.com/duas/arabic-english-transliteration',
        ],
      },
    },
    { upsert: true }
  );
}
