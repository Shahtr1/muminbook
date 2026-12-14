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

export const defaultPlayerWorkspace: PlayerWorkspaceConfig = {
  open: false,
  view: 'browse',
  category: 'Surahs',
  reciter: '',
  search: '',
};
