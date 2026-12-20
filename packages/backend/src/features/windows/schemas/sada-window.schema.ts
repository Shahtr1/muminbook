import { z } from 'zod';
import { maxSadaPlaylistTracks } from '@muminbook/core';

export const sadaWindowSchema = z.strictObject({
  instanceId: z.uuid().optional(),
  open: z.boolean(),
  view: z.enum(['browse', 'now-playing']),
  category: z.enum(['Surahs', 'Reciters', 'Playlists']),
  reciter: z.string().max(120),
  search: z.string().max(200),
});

export const sadaWindowPatchSchema = sadaWindowSchema.partial();
export type SadaWindowConfig = z.infer<typeof sadaWindowSchema>;

export const sadaPlaylistSchema = z.strictObject({
  id: z.uuid(),
  title: z.string().trim().min(1).max(80),
  trackIds: z
    .array(z.string().regex(/^[1-9][0-9]{0,14}:([1-9][0-9]?|10[0-9]|11[0-4])$/))
    .min(1)
    .max(maxSadaPlaylistTracks)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      'Choose each recitation once.'
    ),
});
export type SadaPlaylist = z.infer<typeof sadaPlaylistSchema>;

export const defaultSadaWindow: SadaWindowConfig = {
  open: false,
  view: 'browse',
  category: 'Surahs',
  reciter: '',
  search: '',
};
