import { sadaIdentity, sadaWindowAppearance } from '@muminbook/sada';
import { suhufIdentity, suhufColors } from '@muminbook/suhuf';
import { createNameSearch, type AppsDashboardConfig } from '@muminbook/core';

export const appsCatalog = [
  {
    id: 'suhuf',
    ...suhufIdentity,
    frame: suhufColors.frame,
    category: 'Quran study & research',
    description:
      'Read, compare and study Islamic sources in your own research workspace.',
    features: [
      'Quran, translation and tafsir',
      'Documents and citations',
      'Highlights and comments',
      'Connected source reading',
    ],
    searchTerms: [
      'notes',
      'books',
      'quotations',
      'research',
      'ayah',
      'learning',
    ],
  },
  {
    id: 'sada',
    ...sadaIdentity,
    frame: sadaWindowAppearance.colors.frame,
    category: 'Quran recitation',
    description:
      'Listen to the Quran and build a personal collection of recitations.',
    features: [
      'Browse reciters and surahs',
      'Personal playlists',
      'Follow along with ayat',
      'Playback and repeat controls',
    ],
    searchTerms: [
      'listen',
      'audio',
      'recite',
      'recitation',
      'playlist',
      'surah',
    ],
  },
] as const;

export type AppCatalogEntry = (typeof appsCatalog)[number];

export function findApps(query: string, sort: AppsDashboardConfig['sort']) {
  const apps = createNameSearch(query).filter(appsCatalog, (app) => [
    app.name,
    app.category,
    app.description,
    ...app.features,
    ...app.searchTerms,
  ]);
  if (sort !== 'default') {
    apps.sort((a, b) =>
      sort === 'name-asc'
        ? a.name.localeCompare(b.name)
        : b.name.localeCompare(a.name)
    );
  }
  return apps;
}
