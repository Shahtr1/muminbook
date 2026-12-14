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

export const defaultPlayerWindow: PlayerWindowConfig = {
  open: false,
  view: 'browse',
  category: 'Surahs',
  reciter: '',
  search: '',
};
