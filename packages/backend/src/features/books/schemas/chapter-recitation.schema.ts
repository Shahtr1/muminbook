import { z } from 'zod';

export const recordingSetIdSchema = z.string().regex(/^[1-9][0-9]{0,14}$/u);

export const recitationSetParams = z.object({
  recordingSetId: recordingSetIdSchema,
});

export const chapterRecitationParams = recitationSetParams.extend({
  surah: z.coerce.number().int().min(1).max(114),
});
