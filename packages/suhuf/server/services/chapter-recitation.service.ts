import { z } from 'zod';
import { SERVICE_UNAVAILABLE } from '@muminbook/server/constants/http';
import { quranRecordingSets, type QuranRecordingSetId } from '@muminbook/core';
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

const pending = new Map<string, ReturnType<typeof loadChapterRecitation>>();

async function loadChapterRecitation(
  recordingSetId: QuranRecordingSetId,
  surah: number,
  read: ReadChapterRecitation
) {
  const id = `${recordingSetId}:${surah}`;
  const stored = await ChapterRecitationModel.findById(id).lean();
  if (stored) return stored;

  const { response, wordCounts } = await read(
    quranRecordingSets[recordingSetId].providerId,
    surah
  );
  const { audio_file: audio } = chapterAudio.parse(response);
  appAssert(
    audio.chapter_id === surah,
    SERVICE_UNAVAILABLE,
    'Recording does not match the requested Surah'
  );
  const url = new URL(audio.audio_url, 'https://verses.quran.foundation');
  appAssert(
    url.protocol === 'https:' && !url.username && !url.password,
    SERVICE_UNAVAILABLE,
    'Invalid recitation audio URL'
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
    { _id: { $eq: id } },
    {
      $setOnInsert: {
        audioUrl: url.href,
        providerFileId: audio.id,
        durationMs: audio.duration ?? undefined,
        timings,
      },
    },
    { upsert: true, returnDocument: 'after' }
  ).lean();
}

export async function getChapterRecitation(
  recordingSetId: QuranRecordingSetId,
  surah: number,
  read: ReadChapterRecitation
): Promise<ChapterRecitation | null> {
  const key = `${recordingSetId}:${surah}`;
  let request = pending.get(key);
  if (!request) {
    request = loadChapterRecitation(recordingSetId, surah, read);
    pending.set(key, request);
  }
  try {
    return await request;
  } finally {
    if (pending.get(key) === request) pending.delete(key);
  }
}
