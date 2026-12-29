import catchErrors from '@muminbook/server/utils/catchErrors';
import {
  chapterRecitationParams,
  recitationSetParams,
} from '../schemas/chapter-recitation.schema.js';
import {
  getChapterAudioFiles,
  getChapterRecitation,
} from '../services/chapter-recitation.service.js';
import { requireRecitationCatalog } from '../services/quran-recitation-catalog.service.js';

export const getRecitationCatalogHandler = catchErrors(async (_req, res) => {
  const { sets } = await requireRecitationCatalog();
  return res.json(sets);
});

export const getChapterRecitationHandler = catchErrors(async (req, res) => {
  const { recordingSetId, surah } = chapterRecitationParams.parse(req.params);
  return res.json(await getChapterRecitation(recordingSetId, surah));
});

export const getChapterAudioFilesHandler = catchErrors(async (req, res) => {
  const { recordingSetId } = recitationSetParams.parse(req.params);
  return res.json(await getChapterAudioFiles(recordingSetId));
});
