import { SERVICE_UNAVAILABLE } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import { requireActiveQuranDataset } from './get-active-quran-dataset.service.js';
import { createQuranFoundationClient } from './quran-foundation.client.js';

export async function readChapterRecitation(reciter: number, surah: number) {
  const { QF_CLIENT_ID, QF_CLIENT_SECRET, QF_SCOPE = 'content' } = process.env;
  appAssert(
    QF_CLIENT_ID && QF_CLIENT_SECRET,
    SERVICE_UNAVAILABLE,
    'Quran recitation is unavailable'
  );
  const [client, { structure }] = await Promise.all([
    createQuranFoundationClient(QF_CLIENT_ID, QF_CLIENT_SECRET, QF_SCOPE),
    requireActiveQuranDataset(),
  ]);
  const wordCounts = new Map(
    structure.ayat
      .filter((ayah) => ayah.surahId === surah)
      .map((ayah) => [
        ayah.sno,
        ayah.words?.filter((word) => word.char_type_name === 'word').length ??
          0,
      ])
  );
  return { response: await client.chapterAudio(reciter, surah), wordCounts };
}
