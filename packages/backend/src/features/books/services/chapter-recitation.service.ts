import { z } from 'zod';
import { mongo } from 'mongoose';
import {
  NOT_FOUND,
  SERVICE_UNAVAILABLE,
} from '@muminbook/server/constants/http';
import { requireRecitationCatalog } from './quran-recitation-catalog.service.js';
import { readChapterRecitation } from './read-chapter-recitation.service.js';
import {
  createQuranFoundationClient,
  resolveQuranAudioUrl,
} from './quran-foundation.client.js';
import appAssert from '@muminbook/server/utils/appAssert';
import {
  ChapterRecitationModel,
  type ChapterRecitation,
} from '../models/chapter-recitation.model.js';
export type ReadChapterRecitation = (
  reciter: number,
  surah: number
) => Promise<{ response: unknown; wordCounts: ReadonlyMap<number, number> }>;

const offset = z.number().int().nonnegative();
const positive = z.number().int().positive();
const timestamp = z.object({
  verse_key: z.string(),
  timestamp_from: offset,
  timestamp_to: offset,
  segments: z
    .array(z.tuple([positive, offset, offset]))
    .nullish()
    .catch(undefined),
});
const chapterAudio = z.object({
  audio_file: z.object({
    id: positive,
    chapter_id: positive,
    audio_url: z.string().min(1),
    duration: positive.nullish().catch(undefined),
    timestamps: z.array(z.unknown()).optional(),
  }),
});

const audioFiles = z.object({ audio_files: z.array(z.unknown()).max(114) });
const audioFile = z.object({
  chapter_id: positive.max(114),
  audio_url: z.string().min(1).max(2048),
  file_size: positive.nullish().catch(undefined),
  duration: positive.nullish().catch(undefined),
});

export function parseChapterAudioFiles(response: unknown) {
  const { audio_files: files } = audioFiles.parse(response);
  const chapters = new Map<
    number,
    {
      surah: number;
      audioUrl: string;
      fileSizeBytes?: number | null;
      durationMs?: number | null;
    }
  >();
  for (const file of files) {
    const parsed = audioFile.safeParse(file);
    if (!parsed.success) continue;
    const { chapter_id: surah, audio_url, file_size, duration } = parsed.data;
    try {
      chapters.set(surah, {
        surah,
        audioUrl: resolveQuranAudioUrl(audio_url),
        fileSizeBytes: file_size,
        durationMs: duration,
      });
    } catch {
      // A missing or invalid entry can still be looked up individually.
    }
  }
  return Array.from(chapters.values());
}

async function requireRecordingSet(recordingSetId: string) {
  const { sets, syncedAt } = await requireRecitationCatalog();
  appAssert(
    sets.some(({ id }) => id === recordingSetId),
    NOT_FOUND,
    'Unknown Quran recording set'
  );
  return syncedAt;
}

export async function getChapterAudioFiles(recordingSetId: string) {
  await requireRecordingSet(recordingSetId);
  const { QF_CLIENT_ID, QF_CLIENT_SECRET, QF_SCOPE = 'content' } = process.env;
  appAssert(
    QF_CLIENT_ID && QF_CLIENT_SECRET,
    SERVICE_UNAVAILABLE,
    'Quran recitation is unavailable'
  );
  const client = await createQuranFoundationClient(
    QF_CLIENT_ID,
    QF_CLIENT_SECRET,
    QF_SCOPE
  );
  return parseChapterAudioFiles(
    await client.chapterAudioFiles(Number(recordingSetId))
  );
}

const pending = new Map<string, ReturnType<typeof loadChapterRecitation>>();

async function loadChapterRecitation(
  recordingSetId: string,
  surah: number,
  read: ReadChapterRecitation,
  syncedAt: Date
) {
  const id = `${recordingSetId}:${surah}`;
  const stored = await ChapterRecitationModel.findById(id).lean();
  if (stored?.catalogSyncedAt && stored.catalogSyncedAt >= syncedAt)
    return stored;

  const { response, wordCounts } = await read(Number(recordingSetId), surah);
  const { audio_file: audio } = chapterAudio.parse(response);
  appAssert(
    audio.chapter_id === surah,
    SERVICE_UNAVAILABLE,
    'Recording does not match the requested Surah'
  );
  const timings = (audio.timestamps ?? []).flatMap((raw) => {
    const parsed = timestamp.safeParse(raw);
    if (!parsed.success) return [];
    const timing = parsed.data;
    const [chapter, number] = timing.verse_key.split(':');
    const ayah = Number(number);
    const startMs = timing.timestamp_from;
    const endMs = timing.timestamp_to;
    const count = wordCounts.get(ayah);
    if (chapter !== String(surah) || !count || endMs <= startMs) return [];
    const words = timing.segments;
    const matchedWords =
      words?.length === count &&
      words.every(
        ([position, start, end], index) =>
          position === index + 1 &&
          start >= startMs &&
          end <= endMs &&
          start < end
      );
    return [{ ayah, startMs, endMs, ...(matchedWords && { words }) }];
  });
  return ChapterRecitationModel.findOneAndUpdate(
    {
      _id: { $eq: id },
      $or: [
        { catalogSyncedAt: { $exists: false } },
        { catalogSyncedAt: { $lte: syncedAt } },
      ],
    },
    {
      $set: {
        catalogSyncedAt: syncedAt,
        audioUrl: resolveQuranAudioUrl(audio.audio_url),
        providerFileId: audio.id,
        durationMs: audio.duration ?? null,
        timings,
      },
    },
    { upsert: true, returnDocument: 'after' }
  )
    .lean()
    .catch((error: unknown) => {
      if (error instanceof mongo.MongoServerError && error.code === 11000)
        return ChapterRecitationModel.findById(id).lean();
      throw error;
    });
}

export async function getChapterRecitation(
  recordingSetId: string,
  surah: number,
  read: ReadChapterRecitation = readChapterRecitation
): Promise<ChapterRecitation | null> {
  const syncedAt = await requireRecordingSet(recordingSetId);
  const key = `${recordingSetId}:${surah}:${syncedAt.getTime()}`;
  let request = pending.get(key);
  if (!request) {
    request = loadChapterRecitation(recordingSetId, surah, read, syncedAt);
    pending.set(key, request);
  }
  try {
    return await request;
  } finally {
    if (pending.get(key) === request) pending.delete(key);
  }
}
