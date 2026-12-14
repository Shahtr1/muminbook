import { quranRecordingSets, type QuranRecordingSetId } from '@muminbook/core';
import { z } from 'zod';

export const recordingSetIdSchema = z.custom<QuranRecordingSetId>(
  (value) =>
    typeof value === 'string' &&
    Object.keys(quranRecordingSets).includes(value),
  'Unknown Quran recording set'
);

export const chapterRecitationParams = z.object({
  recordingSetId: recordingSetIdSchema,
  surah: z.coerce.number().int().min(1).max(114),
});
