import { OK } from '@muminbook/server/constants/http';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { CREATED } from '@muminbook/server/constants/http';
import { getUserId } from '../../../utils/getUserId.js';
import {
  playerPlaylistSchema,
  playerWindowPatchSchema,
} from '../schemas/player-window.schema.js';
import {
  getPlayerWindow,
  createPlayerPlaylist,
  savePlayerWindow,
  updatePlayerPlaylist,
} from '../services/player-window.service.js';

export const getPlayerWindowHandler = catchErrors(async (req, res) => {
  const config = await getPlayerWindow(await getUserId(req));
  return res.set('Cache-Control', 'private, no-store').status(OK).json(config);
});

export const savePlayerWindowHandler = catchErrors(async (req, res) => {
  const patch = playerWindowPatchSchema.parse(req.body);
  const config = await savePlayerWindow(await getUserId(req), patch);
  return res.set('Cache-Control', 'private, no-store').status(OK).json(config);
});

export const createPlayerPlaylistHandler = catchErrors(async (req, res) => {
  const playlist = playerPlaylistSchema.parse(req.body);
  const saved = await createPlayerPlaylist(await getUserId(req), playlist);
  return res
    .set('Cache-Control', 'private, no-store')
    .status(CREATED)
    .json(saved);
});

export const updatePlayerPlaylistHandler = catchErrors(async (req, res) => {
  const playlist = playerPlaylistSchema.parse(req.body);
  const saved = await updatePlayerPlaylist(await getUserId(req), playlist);
  return res.set('Cache-Control', 'private, no-store').status(OK).json(saved);
});
