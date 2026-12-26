import {
  INTERNAL_SERVER_ERROR,
  SERVICE_UNAVAILABLE,
} from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import {
  quranDashboardCatalog,
  QuranDashboardModel,
} from '../models/quran-dashboard.model.js';
import SurahModel from '../models/surah.model.js';
import { requireActiveQuranDataset } from './get-active-quran-dataset.service.js';
import { getBookPage } from './get-book-page.service.js';

export async function getQuranDashboard(day: number) {
  const [catalog, dataset] = await Promise.all([
    QuranDashboardModel.findById(quranDashboardCatalog).lean(),
    requireActiveQuranDataset(),
  ]);
  appAssert(
    catalog?.ayat.length && catalog.duas.length,
    SERVICE_UNAVAILABLE,
    'Daily Quran passages are unavailable'
  );

  async function read(reference: {
    surah: number;
    firstAyah: number;
    lastAyah: number;
  }) {
    const { surah, firstAyah, lastAyah } = reference;
    const start = dataset.structure.divisionStarts.get(`surah:${surah}`);
    const total = dataset.counts.surah.find(
      (chapter) => chapter.surah === surah
    )?.totalAyat;
    appAssert(
      start &&
        total &&
        firstAyah > 0 &&
        lastAyah >= firstAyah &&
        lastAyah <= total,
      INTERNAL_SERVER_ERROR,
      'Invalid daily Quran passage'
    );
    const uuid = start + firstAyah - 1;
    const limit = lastAyah - firstAyah + 1;
    const [arabic, translation, chapter] = await Promise.all([
      getBookPage('indopak', { atUuid: uuid, limit, context: 'true' }),
      getBookPage('sahih', { atUuid: uuid, limit, context: 'true' }),
      SurahModel.findOne({ uuid: { $eq: surah } })
        .select('transliteration')
        .lean(),
    ]);
    const inRange = ({ uuid: id }: { uuid: number }) =>
      id >= uuid && id < uuid + limit;
    const verses = arabic.data.filter(inRange);
    const translated = translation.data.filter(inRange);
    appAssert(
      chapter?.transliteration &&
        verses.length === limit &&
        translated.length === limit &&
        verses.every((verse, index) => verse.uuid === translated[index].uuid),
      INTERNAL_SERVER_ERROR,
      'Daily Quran passage is incomplete'
    );
    return {
      surah,
      firstAyah,
      lastAyah,
      uuid,
      name: chapter.transliteration,
      ayat: verses.map(({ uuid: id, content }, index) => ({
        uuid: id,
        text: content.text,
        translation: translated[index].content.text,
      })),
    };
  }

  const [ayah, dua] = await Promise.all([
    read(catalog.ayat[day % catalog.ayat.length]),
    read(catalog.duas[day % catalog.duas.length]),
  ]);
  return { ayah, dua };
}
