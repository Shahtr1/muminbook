import { OK } from '@muminbook/server/constants/http';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { CREATED } from '@muminbook/server/constants/http';
import { getUserId } from '../../../utils/getUserId.js';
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

export const getSadaWindowHandler = catchErrors(async (req, res) => {
  const config = await getSadaWindow(await getUserId(req));
  return res.set('Cache-Control', 'private, no-store').status(OK).json(config);
});

export const saveSadaWindowHandler = catchErrors(async (req, res) => {
  const patch = sadaWindowPatchSchema.parse(req.body);
  const config = await saveSadaWindow(await getUserId(req), patch);
  return res.set('Cache-Control', 'private, no-store').status(OK).json(config);
});

export const createSadaPlaylistHandler = catchErrors(async (req, res) => {
  const playlist = sadaPlaylistSchema.parse(req.body);
  const saved = await createSadaPlaylist(await getUserId(req), playlist);
  return res
    .set('Cache-Control', 'private, no-store')
    .status(CREATED)
    .json(saved);
});

export const updateSadaPlaylistHandler = catchErrors(async (req, res) => {
  const playlist = sadaPlaylistSchema.parse(req.body);
  const saved = await updateSadaPlaylist(await getUserId(req), playlist);
  return res.set('Cache-Control', 'private, no-store').status(OK).json(saved);
});
