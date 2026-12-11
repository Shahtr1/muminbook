import QuranContentModel from '../models/quran-content.model.js';
import { log } from '../../../utils/log.js';
import { readBundledText } from '../services/quran-source.js';

interface InitContentLayerOptions {
  folder: string;
  category: 'quran' | 'translation' | 'tafsir';
  source: string;
  locale: string;
  parseFootnotes?: boolean;
}

const parseFootnotes = (raw?: string): Record<string, string> => {
  if (!raw) return {};

  const result: Record<string, string> = {};
  const entries = raw.split('\n');

  for (const entry of entries) {
    const match = entry.match(/^\[(\d+)]\s*(.*)$/);
    if (!match) continue;

    const [, key, value] = match;
    result[key] = value.trim();
  }

  return result;
};

const initContentLayer = async ({
  folder,
  category,
  source,
  locale,
  parseFootnotes: shouldParseFootnotes = false,
}: InitContentLayerOptions): Promise<void> => {
  const raw = [...readBundledText(folder).values()];
  const existing = await QuranContentModel.find({ category, source })
    .select('uuid text')
    .lean();
  if (existing.length) {
    const textByUuid = new Map(existing.map(({ uuid, text }) => [uuid, text]));
    const mismatch = raw.find(
      (ayah) => textByUuid.get(ayah.uuid) !== ayah.ayah
    );
    if (
      mismatch ||
      existing.length !== raw.length ||
      textByUuid.size !== raw.length
    ) {
      throw new Error(
        `Stored reading "${source}" differs from the bundled text${mismatch ? ` at ayah ${mismatch.uuid}` : ''}.`
      );
    }
    log.info(
      `${source} (${category}) already initialized (${existing.length} entries verified).`
    );
    return;
  }

  const mapped = raw.map((ayah) => ({
    uuid: ayah.uuid,
    category,
    source,
    locale,
    text: ayah.ayah,
    footnotes:
      shouldParseFootnotes && ayah.footnotes
        ? parseFootnotes(ayah.footnotes)
        : undefined,
  }));

  await QuranContentModel.insertMany(mapped);

  log.success(`${source} (${category}) initialized successfully.`);
};

export default initContentLayer;
