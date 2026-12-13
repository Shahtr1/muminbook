import {
  QuranDivisionType,
  type QuranPassage,
  type QuranStructure,
} from '@muminbook/core';
import JuzModel from '../models/juz.model.js';
import {
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SyncedQuranAyahModel,
  type SyncedQuranAyah,
} from '../models/quran-sync.model.js';
import { indexQuranStructure } from './quran-source.js';

function countDivisions(passages: QuranPassage[]): QuranStructure {
  const counts = (type: QuranDivisionType) => {
    const totals = new Map<number, number>();
    for (const { divisions } of passages) {
      const number = divisions[type];
      totals.set(number, (totals.get(number) ?? 0) + 1);
    }
    return [...totals].sort(([first], [second]) => first - second);
  };
  const { Surah, Juz, Manzil, Hizb, Ruku } = QuranDivisionType;
  return {
    surah: counts(Surah).map(([surah, totalAyat]) => ({ surah, totalAyat })),
    juz: counts(Juz).map(([juz, totalAyat]) => ({ juz, totalAyat })),
    manzil: counts(Manzil).map(([manzil, totalAyat]) => ({
      manzil,
      totalAyat,
    })),
    hizb: counts(Hizb).map(([hizb, totalAyat]) => ({ hizb, totalAyat })),
    ruku: counts(Ruku).map(([ruku, totalAyat]) => ({ ruku, totalAyat })),
  };
}

async function loadDataset(generation: string) {
  const [ayahs, juz] = await Promise.all([
    SyncedQuranAyahModel.find({ generation })
      .sort({ uuid: 1 })
      .select('-_id -generation -expiresAt -__v')
      .lean<SyncedQuranAyah[]>(),
    JuzModel.find().select('uuid').lean(),
  ]);
  const structure = indexQuranStructure(ayahs);
  const juzIds = new Map(juz.map(({ uuid, _id }) => [uuid, _id]));
  if (ayahs.some(({ juzId }) => !juzIds.has(juzId))) {
    throw new Error('A synced Quran juz is missing from the local catalog.');
  }

  return { structure, juzIds, counts: countDivisions(structure.passages) };
}

let cached:
  { generation: string; dataset: ReturnType<typeof loadDataset> } | undefined;

export async function getActiveQuranDataset() {
  const active = await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID)
    .select('generation')
    .lean();
  if (!active?.generation) return undefined;

  // Share a single load per generation while requests begin using a new import.
  if (cached?.generation !== active.generation) {
    const entry = {
      generation: active.generation,
      dataset: loadDataset(active.generation),
    };
    cached = entry;
    void entry.dataset.catch(() => {
      if (cached === entry) cached = undefined;
    });
  }
  return cached.dataset;
}
