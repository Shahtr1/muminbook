import { randomUUID } from 'node:crypto';
import {
  HadithLibraryStateModel,
  HadithRecordModel,
  HADITH_LIBRARY_ID,
  type HadithLibraryState,
} from '../models/hadith-library.model.js';
import {
  normalizeHadithSearch,
  readHadeethEncArchives,
} from './hadeethenc-source.service.js';
import {
  hadithCollectionIds,
  hadithCollections,
  type HadithCollection,
  type HadithEntry,
  type HadithGrade,
  type HadithLanguage,
  type HadithSortOrder,
} from '@muminbook/core';
import { SERVICE_UNAVAILABLE } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';

export function getHadithLibraryState(): Promise<HadithLibraryState | null> {
  return HadithLibraryStateModel.findById(HADITH_LIBRARY_ID).lean().exec();
}

export function getHadithCatalog(): Promise<Pick<
  HadithLibraryState,
  'collections' | 'previews'
> | null> {
  return HadithLibraryStateModel.findById(HADITH_LIBRARY_ID)
    .select('collections previews')
    .lean()
    .exec();
}

async function archiveRequest(
  language: HadithLanguage,
  method: 'GET' | 'HEAD'
) {
  const response = await fetch(
    `https://hadeethenc.com/en/browse/download/${language}/sqlite`,
    {
      method,
      signal: AbortSignal.timeout(60_000),
      cache: 'no-cache',
    }
  );
  if (!response.ok || new URL(response.url).hostname !== 'hadeethenc.com') {
    throw new Error(
      `HadeethEnc ${language} download returned ${response.status}`
    );
  }
  return {
    response,
    url: response.url,
    etag: response.headers.get('etag') ?? undefined,
  };
}

async function archiveBytes(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('HadeethEnc archive response was empty');
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 24 * 1024 * 1024)
        throw new Error('HadeethEnc archive exceeds download limit');
      chunks.push(value);
    }
    return Buffer.concat(chunks);
  } finally {
    await reader.cancel();
  }
}

export async function syncHadithLibrary() {
  const previous = await getHadithLibraryState();
  if (previous) {
    const [ar, en] = await Promise.all([
      archiveRequest('ar', 'HEAD'),
      archiveRequest('en', 'HEAD'),
    ]);
    if (
      previous.previews &&
      ar.etag &&
      en.etag &&
      ar.url === previous.downloads.ar.url &&
      en.url === previous.downloads.en.url &&
      ar.etag === previous.downloads.ar.etag &&
      en.etag === previous.downloads.en.etag
    )
      return { updated: false };
  }
  const [ar, en] = await Promise.all([
    archiveRequest('ar', 'GET'),
    archiveRequest('en', 'GET'),
  ]);
  const [arabic, english] = await Promise.all([
    archiveBytes(ar.response),
    archiveBytes(en.response),
  ]);
  const { entries, topics } = await readHadeethEncArchives(arabic, english);
  const previews: Partial<Record<HadithCollection, string>> = {};
  for (const source of hadithCollectionIds) {
    const candidates = entries.filter((entry) =>
      entry.collections.some((collection) => collection.source === source)
    );
    const sample = candidates.find(
      (entry) => entry.grade === 'sahih' && entry.en
    );
    if (!candidates.length)
      throw new Error(
        `HadeethEnc download lacks collection attributions for ${source}`
      );
    if (sample?.en) previews[source] = sample.en.text;
  }
  const generation = randomUUID();
  try {
    for (let index = 0; index < entries.length; index += 250) {
      await HadithRecordModel.insertMany(
        entries.slice(index, index + 250).map((entry) => ({
          ...entry,
          generation,
          searchText: normalizeHadithSearch(
            [
              entry.ar.title,
              entry.ar.text,
              entry.en?.title,
              entry.en?.text,
              ...entry.collections.flatMap(({ number }) => number ?? []),
            ].join('\n')
          ),
        }))
      );
    }
    const state = {
      generation,
      previousGeneration: previous?.generation,
      topics,
      collections: hadithCollectionIds,
      previews,
      downloads: {
        ar: { url: ar.url, etag: ar.etag },
        en: { url: en.url, etag: en.etag },
      },
    };
    if (previous) {
      const result = await HadithLibraryStateModel.updateOne(
        { _id: HADITH_LIBRARY_ID, generation: { $eq: previous.generation } },
        { $set: state }
      );
      if (!result.modifiedCount)
        throw new Error('Another hadith import published a newer snapshot');
    } else {
      await HadithLibraryStateModel.create({
        _id: HADITH_LIBRARY_ID,
        ...state,
      });
    }
  } catch (error) {
    const active = await getHadithLibraryState();
    if (active?.generation !== generation)
      await HadithRecordModel.deleteMany({ generation: { $eq: generation } });
    throw error;
  }
  if (previous?.previousGeneration) {
    await HadithRecordModel.deleteMany({
      generation: { $eq: previous.previousGeneration },
    });
  }
  return {
    updated: true,
    entries: entries.length,
    english: entries.filter(({ en: text }) => text).length,
  };
}

export async function listHadiths(
  source: HadithCollection | undefined,
  filters: {
    search?: string;
    topic?: number;
    grade?: HadithGrade;
    order?: HadithSortOrder;
    after?: number;
    afterGrade?: HadithGrade;
    afterRef?: string;
    includeSourceEntries?: boolean;
    limit: number;
  }
) {
  const state = await getHadithLibraryState();
  appAssert(state, SERVICE_UNAVAILABLE, 'Hadith library is unavailable');
  const generation = state.generation;
  const addSourceEntries = (items: HadithEntry[]) =>
    source && filters.includeSourceEntries
      ? attachSourceEntries(source, generation, items)
      : items;
  const topic = filters.topic;
  const included = new Set(topic === undefined ? [] : [topic]);
  if (topic !== undefined) {
    const children = new Map<number, number[]>();
    for (const { id, parentId } of state.topics) {
      if (parentId === null) continue;
      const ids = children.get(parentId) ?? [];
      ids.push(id);
      children.set(parentId, ids);
    }
    for (const parent of included)
      for (const child of children.get(parent) ?? []) included.add(child);
  }
  const search = normalizeHadithSearch(filters.search ?? '');
  const textSearch = {
    $expr: { $gte: [{ $indexOfCP: ['$searchText', { $literal: search }] }, 0] },
  };
  const searchId = /^[0-9]{1,15}$/u.test(search) ? Number(search) : undefined;
  const baseFilter = {
    generation: { $eq: state.generation },
    ...(source && { 'collections.source': { $eq: source } }),
    ...(topic !== undefined && { topics: { $in: [...included] } }),
    ...(search &&
      (searchId === undefined
        ? textSearch
        : { $or: [{ id: { $eq: searchId } }, textSearch] })),
  };
  function readPage(
    grade: HadithGrade | undefined,
    after: number | undefined,
    limit: number
  ) {
    return HadithRecordModel.find({
      ...baseFilter,
      ...(grade && { grade: { $eq: grade } }),
      ...(after !== undefined && { id: { $gt: after } }),
    })
      .sort({ id: 1 })
      .limit(limit)
      .select('-generation -searchText -_id -__v')
      .lean();
  }
  const pageSize = filters.limit + 1;
  if (
    source &&
    (filters.order === 'number' || filters.order === 'number-desc')
  ) {
    const direction = filters.order === 'number' ? 1 : -1;
    const comparison = direction === 1 ? '$gt' : '$lt';
    const unnumbered = direction * Number.MAX_SAFE_INTEGER;
    const id = filters.after;
    const reference = /^([0-9]{1,15})([a-z]?)$/u.exec(filters.afterRef ?? '');
    const number = reference ? Number(reference[1]) : unnumbered;
    const suffix = reference?.[2] ?? '';
    const rows = await HadithRecordModel.aggregate<HadithEntry>([
      {
        $match: {
          ...baseFilter,
          ...(filters.grade && { grade: { $eq: filters.grade } }),
        },
      },
      {
        $set: {
          matchedCollection: {
            $first: {
              $filter: {
                input: '$collections',
                as: 'collection',
                cond: { $eq: ['$$collection.source', { $literal: source }] },
              },
            },
          },
        },
      },
      {
        $set: {
          referenceParts: {
            $regexFind: {
              input: {
                $toLower: { $ifNull: ['$matchedCollection.number', ''] },
              },
              regex: '^([0-9]{1,15})([a-z]?)$',
            },
          },
        },
      },
      {
        $set: {
          sortNumber: {
            $convert: {
              input: { $arrayElemAt: ['$referenceParts.captures', 0] },
              to: 'double',
              onNull: unnumbered,
              onError: unnumbered,
            },
          },
          sortSuffix: {
            $ifNull: [{ $arrayElemAt: ['$referenceParts.captures', 1] }, ''],
          },
        },
      },
      ...(id === undefined
        ? []
        : [
            {
              $match: {
                $or: [
                  { sortNumber: { [comparison]: number } },
                  {
                    sortNumber: { $eq: number },
                    sortSuffix: { [comparison]: suffix },
                  },
                  {
                    sortNumber: { $eq: number },
                    sortSuffix: { $eq: suffix },
                    id: { $gt: id },
                  },
                ],
              },
            },
          ]),
      { $sort: { sortNumber: direction, sortSuffix: direction, id: 1 } },
      { $limit: pageSize },
      {
        $project: {
          matchedCollection: 0,
          referenceParts: 0,
          sortNumber: 0,
          sortSuffix: 0,
          generation: 0,
          searchText: 0,
          _id: 0,
          __v: 0,
        },
      },
    ]);
    const items = rows.slice(0, filters.limit);
    const last = rows.length === pageSize ? items[items.length - 1] : undefined;
    const lastReference = last?.collections
      .find((collection) => collection.source === source)
      ?.number?.toLowerCase();
    return {
      items: await addSourceEntries(items),
      next: last?.id ?? null,
      nextReference: last
        ? /^[0-9]{1,15}[a-z]?$/u.test(lastReference ?? '')
          ? lastReference
          : 'none'
        : null,
    };
  }
  if (filters.order !== 'grade' && filters.order !== 'weakest') {
    const rows = await readPage(filters.grade, filters.after, pageSize);
    const items = rows.slice(0, filters.limit);
    return {
      items: await addSourceEntries(items),
      next:
        rows.length === pageSize ? (items[items.length - 1]?.id ?? null) : null,
    };
  }
  const orderedGrades: readonly HadithGrade[] =
    filters.order === 'weakest'
      ? ['daif', 'hasan', 'sahih', 'other']
      : ['sahih', 'hasan', 'daif', 'other'];
  const start = filters.afterGrade
    ? orderedGrades.indexOf(filters.afterGrade)
    : 0;
  const grades = orderedGrades
    .slice(start)
    .filter((grade) => !filters.grade || filters.grade === grade);
  const rows: Awaited<ReturnType<typeof readPage>> = [];
  for (const grade of grades) {
    rows.push(
      ...(await readPage(
        grade,
        grade === filters.afterGrade ? filters.after : undefined,
        pageSize - rows.length
      ))
    );
    if (rows.length === pageSize) break;
  }
  const items = rows.slice(0, filters.limit);
  const last = rows.length === pageSize ? items[items.length - 1] : undefined;
  return {
    items: await addSourceEntries(items),
    next: last?.id ?? null,
    nextGrade: last?.grade ?? null,
  };
}

async function attachSourceEntries(
  source: HadithCollection,
  generation: string,
  items: HadithEntry[]
) {
  const numberOf = (entry: Pick<HadithEntry, 'collections'>) =>
    entry.collections.find((collection) => collection.source === source)
      ?.number;
  const numbers = [...new Set(items.flatMap((item) => numberOf(item) ?? []))];
  if (!numbers.length) return items;
  const candidates = await HadithRecordModel.find({
    generation: { $eq: generation },
    collections: {
      $elemMatch: { source: { $eq: source }, number: { $in: numbers } },
    },
  })
    .select('id ar.title grade collections')
    .sort({ id: 1 })
    .lean();
  const keyOf = (item: {
    collections: HadithEntry['collections'];
    ar: { title: string };
    grade: HadithGrade;
  }) =>
    JSON.stringify([
      numberOf(item),
      item.grade,
      normalizeHadithSearch(item.ar.title),
    ]);
  const groups = new Map<string, NonNullable<HadithEntry['sourceEntries']>>();
  for (const item of candidates) {
    if (!normalizeHadithSearch(item.ar.title)) continue;
    const key = keyOf(item);
    const group = groups.get(key) ?? [];
    group.push({
      id: item.id,
      // HadeethEnc's public entry pairs this record with al-Nawawi's Forty Hadith, #3.
      ...(item.id === 66512 && {
        label: 'Also in al-Nawawi’s Forty Hadith · #3',
      }),
    });
    groups.set(key, group);
  }
  return items.map((item) => {
    const sourceEntries = groups.get(keyOf(item));
    return sourceEntries && sourceEntries.length > 1
      ? { ...item, sourceEntries }
      : item;
  });
}

export async function getHadith(
  source: HadithCollection | undefined,
  id: number,
  includeSourceEntries = false
) {
  const state = await getHadithLibraryState();
  if (!state) return null;
  const item = await HadithRecordModel.findOne({
    generation: { $eq: state.generation },
    id: { $eq: id },
    ...(source && { 'collections.source': { $eq: source } }),
  })
    .select('-generation -searchText -_id -__v')
    .lean();
  if (!item || !source || !includeSourceEntries) return item;
  const [entry] = await attachSourceEntries(source, state.generation, [item]);
  return entry ?? item;
}

export async function resolveHadithCitation(
  source: HadithCollection,
  id: number,
  includeQuotation?: boolean,
  language?: HadithLanguage
) {
  const entry = await getHadith(source, id);
  if (!entry || (language === 'en' && !entry.en)) return;
  const english = language === 'ar' ? undefined : entry.en;
  const edition = english ? entry.editions.en : entry.editions.ar;
  if (!edition) return;
  const text = english ?? entry.ar;
  const title = hadithCollections[source].title;
  const reference = entry.collections.find(
    (collection) => collection.source === source
  )?.number;
  return {
    citation: {
      address: { source, edition, kind: 'hadith', passage: String(id) },
      label: reference
        ? `${title} ${reference}`
        : `${title} · HadeethEnc ${id}`,
    },
    uuid: id,
    title,
    ...(includeQuotation && {
      quotationText: text.text,
      annotationSections: {
        explanation: text.explanation,
        benefits: text.lessons?.join(' '),
        references: entry.reference,
      },
    }),
  };
}
