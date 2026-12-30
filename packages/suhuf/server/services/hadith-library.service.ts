import { randomUUID } from 'node:crypto';
import {
  HadithLibraryStateModel,
  HadithRecordModel,
  HADITH_LIBRARY_ID,
} from '../models/hadith-library.model.js';
import {
  normalizeHadithSearch,
  readHadeethEncArchives,
} from './hadeethenc-source.service.js';
import {
  hadithCollectionIds,
  hadithCollections,
  type HadithCollection,
  type HadithGrade,
  type HadithLanguage,
} from '@muminbook/core';
import { SERVICE_UNAVAILABLE } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';

export const getHadithLibraryState = () =>
  HadithLibraryStateModel.findById(HADITH_LIBRARY_ID).lean();

export const getHadithCatalog = () =>
  HadithLibraryStateModel.findById(HADITH_LIBRARY_ID)
    .select('collections previews')
    .lean();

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
    after?: number;
    limit: number;
  }
) {
  const state = await getHadithLibraryState();
  appAssert(state, SERVICE_UNAVAILABLE, 'Hadith library is unavailable');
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
  const rows = await HadithRecordModel.find({
    generation: { $eq: state.generation },
    ...(source && { 'collections.source': { $eq: source } }),
    ...(topic !== undefined && { topics: { $in: [...included] } }),
    ...(filters.grade && { grade: { $eq: filters.grade } }),
    ...(filters.after && { id: { $gt: filters.after } }),
    ...(search && {
      $expr: {
        $gte: [{ $indexOfCP: ['$searchText', { $literal: search }] }, 0],
      },
    }),
  })
    .sort({ id: 1 })
    .limit(filters.limit + 1)
    .select('-generation -searchText -_id -__v')
    .lean();
  const items = rows.slice(0, filters.limit);
  return {
    items,
    next: rows.length > filters.limit ? (items.at(-1)?.id ?? null) : null,
  };
}

export async function getHadith(
  source: HadithCollection | undefined,
  id: number
) {
  const state = await getHadithLibraryState();
  if (!state) return null;
  return HadithRecordModel.findOne({
    generation: { $eq: state.generation },
    id: { $eq: id },
    ...(source && { 'collections.source': { $eq: source } }),
  })
    .select('-generation -searchText -_id -__v')
    .lean();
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
    ...(includeQuotation && { quotationText: (english ?? entry.ar).text }),
  };
}
