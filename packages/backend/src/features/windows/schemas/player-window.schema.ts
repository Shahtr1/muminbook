import { z } from 'zod';

export const playerWindowSchema = z.strictObject({
  open: z.boolean(),
  view: z.enum(['browse', 'now-playing']),
  category: z.enum(['Surahs', 'Reciters', 'Playlists']),
  reciter: z.string().max(120),
  search: z.string().max(200),
});

export const playerWindowPatchSchema = playerWindowSchema.partial();
export type PlayerWindowConfig = z.infer<typeof playerWindowSchema>;

export const playerPlaylistSchema = z.strictObject({
  id: z.uuid(),
  title: z.string().trim().min(1).max(80),
  trackIds: z
    .array(z.string().regex(/^sample-([1-9][0-9]?|10[0-9]|11[0-4])-[1-5]$/))
    .min(1)
    .max(570)
    .refine(
      (ids) => new Set(ids).size === ids.length,
      'Choose each recitation once.'
    ),
});
export type PlayerPlaylist = z.infer<typeof playerPlaylistSchema>;

export const defaultPlayerWindow: PlayerWindowConfig = {
  open: false,
  view: 'browse',
  category: 'Surahs',
  reciter: '',
  search: '',
};
