export const sadaBrowseCategories = [
  'Surahs',
  'Reciters',
  'Playlists',
] as const;

export interface SadaWorkspaceConfig {
  instanceId?: string;
  open: boolean;
  view: 'browse' | 'now-playing';
  category: (typeof sadaBrowseCategories)[number];
  reciter: string;
  search: string;
}

export interface SadaPlaylist {
  id: string;
  title: string;
  trackIds: string[];
}

export type SadaWorkspace = SadaWorkspaceConfig & {
  playlists?: SadaPlaylist[];
};

export const defaultSadaWorkspace: SadaWorkspace = {
  open: false,
  view: 'browse',
  category: 'Surahs',
  reciter: '',
  search: '',
};
