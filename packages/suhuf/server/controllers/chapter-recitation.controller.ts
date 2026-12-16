import catchErrors from '@muminbook/server/utils/catchErrors';
import { chapterRecitationParams } from '../schemas/chapter-recitation.schema.js';
import {
  getChapterRecitation,
  type ReadChapterRecitation,
} from '../services/chapter-recitation.service.js';

export const getChapterRecitationHandler = (read: ReadChapterRecitation) =>
  catchErrors(async (req, res) => {
    const { recordingSetId, surah } = chapterRecitationParams.parse(req.params);
    return res.json(await getChapterRecitation(recordingSetId, surah, read));
  });
