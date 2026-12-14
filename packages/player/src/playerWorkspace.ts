export const playerBrowseCategories = [
  'Surahs',
  'Reciters',
  'Playlists',
] as const;

export interface PlayerWorkspaceConfig {
  open: boolean;
  view: 'browse' | 'now-playing';
  category: (typeof playerBrowseCategories)[number];
  reciter: string;
  search: string;
}

export interface PlayerPlaylist {
  id: string;
  title: string;
  trackIds: string[];
}

export type PlayerWorkspace = PlayerWorkspaceConfig & {
  playlists?: PlayerPlaylist[];
};

export const defaultPlayerWorkspace: PlayerWorkspace = {
  open: false,
  view: 'browse',
  category: 'Surahs',
  reciter: '',
  search: '',
};
