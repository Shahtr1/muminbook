import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { unzipSync } from 'fflate';
import { z } from 'zod';
import {
  hadithCollectionIds,
  type HadithCollection,
  type HadithEntry,
  type HadithLanguage,
  type HadithTopic,
} from '@muminbook/core';

const identifier = z.number().int().positive();
const common = {
  id: identifier,
  title: z.string(),
  hadeeth: z.string().refine((value) => Boolean(value.trim())),
  grade: z.string().nullable(),
  attribution: z.string().nullable(),
  explanation: z.string().nullable(),
  hints: z.string().nullable(),
};
const arabicSchema = z.object({
  ...common,
  version: identifier,
  reference: z.string().nullable(),
});
const englishSchema = z.object({ ...common, ar_version: identifier });
const categorySchema = z.object({
  id: identifier,
  title: z.string(),
  parent_id: z.number().int().nonnegative(),
});
const membershipSchema = z.object({
  category_id: identifier,
  hadeeth_id: identifier,
});

export function normalizeHadithSearch(value: string) {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu, '')
    .replace(/[أإآٱ]/gu, 'ا')
    .trim();
}

const names: Record<HadithCollection, RegExp> = {
  'sahih-bukhari': /البخاري/u,
  'sahih-muslim': /(?:^|[\sو])مسلم(?:$|[\s،.:()])/u,
  'sunan-abi-dawud': /اب[ويا] داو[دو]د?/u,
  'jami-al-tirmidhi': /الترمذي/u,
  'sunan-al-nasai': /النسا[ئي]ي/u,
  'sunan-ibn-majah': /ابن ماج[هة]/u,
};

export function hadithCollectionsFromAttribution(
  attribution: string,
  reference: string
) {
  const normalized = normalizeHadithSearch(attribution);
  return hadithCollectionIds.flatMap((source) => {
    const agreedUpon =
      normalized === 'متفق عليه' &&
      (source === 'sahih-bukhari' || source === 'sahih-muslim');
    if (!agreedUpon && !names[source].test(normalized)) return [];
    // Only accept a number when the takhrij names the collection and supplies a volume/page before it.
    let number: string | undefined;
    for (const line of reference.split('\n')) {
      const normalizedLine = normalizeHadithSearch(line);
      const name = names[source].exec(normalizedLine);
      if (!name) continue;
      number = normalizedLine
        .slice(name.index + name[0].length)
        .match(
          /^\s*\(\s*[0-9]+\s*\/\s*[0-9]+\s*\)\s*\(\s*([0-9]+[a-z]?)\s*\)/iu
        )?.[1];
      if (number) break;
    }
    return [{ source, ...(number && { number }) }];
  });
}

function translateRow(
  row: z.infer<typeof arabicSchema> | z.infer<typeof englishSchema>
) {
  return {
    title: row.title,
    text: row.hadeeth,
    grade: row.grade ?? '',
    attribution: row.attribution ?? '',
    explanation: row.explanation ?? '',
    lessons: row.hints ? z.array(z.string()).parse(JSON.parse(row.hints)) : [],
  };
}

function edition(version: number, language: HadithLanguage, text: string) {
  const digest = createHash('sha256').update(text).digest('hex');
  return `hadeethenc:${language}:${version}:${digest}`;
}

export function joinHadithRow(
  ar: z.infer<typeof arabicSchema>,
  en: z.infer<typeof englishSchema> | undefined,
  topics: number[]
): HadithEntry {
  const reference = ar.reference ?? '';
  const grade = normalizeHadithSearch(ar.grade ?? '');
  const aligned = en?.ar_version === ar.version ? en : undefined;
  return {
    id: ar.id,
    ar: translateRow(ar),
    en: aligned && translateRow(aligned),
    englishStatus: aligned ? 'available' : en ? 'pending' : 'unavailable',
    grade:
      grade === 'صحيح'
        ? 'sahih'
        : grade === 'حسن'
          ? 'hasan'
          : grade === 'ضعيف'
            ? 'daif'
            : 'other',
    topics,
    reference,
    collections: hadithCollectionsFromAttribution(
      ar.attribution ?? '',
      reference
    ),
    editions: {
      ar: edition(ar.version, 'ar', JSON.stringify(translateRow(ar))),
      en:
        aligned &&
        edition(ar.version, 'en', JSON.stringify(translateRow(aligned))),
    },
  };
}

async function openArchive(
  directory: string,
  language: HadithLanguage,
  bytes: Uint8Array
) {
  const filename = `${language}.sqlite`;
  const tables = unzipSync(bytes, {
    filter: ({ name, originalSize }) =>
      name === filename && originalSize < 64 * 1024 * 1024,
  });
  const database = tables[filename];
  if (!database) throw new Error(`Missing ${language} HadeethEnc database`);
  const path = join(directory, filename);
  await writeFile(path, database, { flag: 'wx' });
  return new DatabaseSync(path, { readOnly: true });
}

export async function readHadeethEncArchives(
  arBytes: Uint8Array,
  enBytes: Uint8Array
) {
  const directory = await mkdtemp(join(tmpdir(), 'suhuf-hadith-'));
  let ar: DatabaseSync | undefined;
  let en: DatabaseSync | undefined;
  try {
    ar = await openArchive(directory, 'ar', arBytes);
    en = await openArchive(directory, 'en', enBytes);
    const english = new Map(
      z
        .array(englishSchema)
        .parse(en.prepare('SELECT * FROM hadeeths').all())
        .map((row) => [row.id, row])
    );
    const enTopics = new Map(
      z
        .array(categorySchema)
        .parse(en.prepare('SELECT * FROM categories').all())
        .map((row) => [row.id, row.title])
    );
    const topics: HadithTopic[] = z
      .array(categorySchema)
      .parse(ar.prepare('SELECT * FROM categories').all())
      .map((row) => ({
        id: row.id,
        parentId: row.parent_id || null,
        ar: row.title,
        en: enTopics.get(row.id),
      }));
    const memberships = new Map<number, Set<number>>();
    const topicIds = new Set(topics.map(({ id }) => id));
    for (const membership of z
      .array(membershipSchema)
      .parse(ar.prepare('SELECT * FROM category_hadeeth').all())) {
      if (!topicIds.has(membership.category_id))
        throw new Error('Unknown HadeethEnc topic');
      const entryTopics =
        memberships.get(membership.hadeeth_id) ?? new Set<number>();
      entryTopics.add(membership.category_id);
      memberships.set(membership.hadeeth_id, entryTopics);
    }
    const arabic = z
      .array(arabicSchema)
      .parse(ar.prepare('SELECT * FROM hadeeths WHERE current = 1').all());
    const ids = new Set(arabic.map(({ id }) => id));
    if (!arabic.length || !english.size || ids.size !== arabic.length)
      throw new Error('Invalid HadeethEnc corpus');
    return {
      topics,
      entries: arabic.map((row) =>
        joinHadithRow(row, english.get(row.id), [
          ...(memberships.get(row.id) ?? []),
        ])
      ),
    };
  } finally {
    en?.close();
    ar?.close();
    await rm(directory, { recursive: true, force: true });
  }
}
