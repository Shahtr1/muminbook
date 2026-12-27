import { OK } from '@muminbook/server/constants/http';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { CREATED, NOT_FOUND } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import { getUserId } from '../../../utils/getUserId.js';
import { requireRecitationCatalog } from '../../books/services/quran-recitation-catalog.service.js';
import {
  sadaPlaylistSchema,
  sadaWindowPatchSchema,
} from '../schemas/sada-window.schema.js';
import {
  getSadaWindow,
  createSadaPlaylist,
  saveSadaWindow,
  updateSadaPlaylist,
} from '../services/sada-window.service.js';

async function checkRecordingSets(ids: Iterable<string>) {
  const catalog = await requireRecitationCatalog();
  const available = new Set(catalog.sets.map(({ id }) => id));
  for (const id of ids)
    appAssert(
      available.has(id),
      NOT_FOUND,
      'This Quran recitation is unavailable.'
    );
}

export const getSadaWindowHandler = catchErrors(async (req, res) => {
  const config = await getSadaWindow(await getUserId(req));
  return res.set('Cache-Control', 'private, no-store').status(OK).json(config);
});

export const saveSadaWindowHandler = catchErrors(async (req, res) => {
  const patch = sadaWindowPatchSchema.parse(req.body);
  if (patch.reciter) await checkRecordingSets([patch.reciter]);
  const config = await saveSadaWindow(await getUserId(req), patch);
  return res.set('Cache-Control', 'private, no-store').status(OK).json(config);
});

export const createSadaPlaylistHandler = catchErrors(async (req, res) => {
  const playlist = sadaPlaylistSchema.parse(req.body);
  await checkRecordingSets(
    new Set(playlist.trackIds.map((track) => track.split(':')[0]))
  );
  const saved = await createSadaPlaylist(await getUserId(req), playlist);
  return res
    .set('Cache-Control', 'private, no-store')
    .status(CREATED)
    .json(saved);
});

export const updateSadaPlaylistHandler = catchErrors(async (req, res) => {
  const playlist = sadaPlaylistSchema.parse(req.body);
  await checkRecordingSets(
    new Set(playlist.trackIds.map((track) => track.split(':')[0]))
  );
  const saved = await updateSadaPlaylist(await getUserId(req), playlist);
  return res.set('Cache-Control', 'private, no-store').status(OK).json(saved);
});
