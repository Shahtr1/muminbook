import catchErrors from '@muminbook/server/utils/catchErrors';
import { getUserId } from '@muminbook/server/requestOwner';
import { quranReadingPreferencesSchema } from '../schemas/quran-reading-preferences.schema.js';
import {
  getQuranReadingPreferences,
  saveQuranReadingPreferences,
} from '../services/quran-reading-preferences.service.js';

export const getQuranReadingPreferencesHandler = catchErrors(
  async (req, res) => {
    return res.json(await getQuranReadingPreferences(await getUserId(req)));
  }
);

export const saveQuranReadingPreferencesHandler = catchErrors(
  async (req, res) => {
    const preferences = quranReadingPreferencesSchema.parse(req.body);
    return res.json(
      await saveQuranReadingPreferences(await getUserId(req), preferences)
    );
  }
);
