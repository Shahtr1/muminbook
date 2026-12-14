import {
  PlayerPlaybackModesPreview,
  PlayerWidgetPreview,
  PlayerWindowPreview,
} from './components/PlayerPreviews';
import { playerIdentity } from './playerIdentity';
import { playerPalette } from './playerColors';
import { ReciterBackIcon } from './icons/ReciterBackIcon';

export const playerStudio = {
  tokens: Object.entries(playerPalette).map(
    ([role, colors]) =>
      ({
        name: `player.${role}`,
        prop: `player.${role}`,
        value: colors.light,
        category: 'colors',
        section: 'colors',
        group: 'Player palette',
        conditions: { _dark: colors.dark },
      }) as const
  ),
  icons: [
    {
      name: 'Player mark',
      app: playerIdentity.icon,
      useOriginalColors: true,
      searchTerms: 'Quran recitation audio headphones window',
    },
    {
      name: 'Back to reciters',
      app: ReciterBackIcon,
    },
  ],
  specimens: [
    {
      category: 'components',
      name: 'Player playback icons',
      variants: 'Shuffle on and off · Repeat off, all, and one · Mute',
      description:
        'Use the sample controls to change playback modes and reveal their tooltips.',
      usage: '<PlayerPlaybackModes />',
      Preview: PlayerPlaybackModesPreview,
    },
    {
      category: 'layout',
      name: 'Quran Player window',
      variants:
        'White glass · Black glass · Browse · Reciters · Playlists · Now Playing · Queue',
      description:
        'Switch UI Studio’s appearance to preview white and black glass. Open a reciter to search their recordings or scroll the results with the Player scrollbar.',
      usage: '<PlayerWindow nowPlaying={nowPlaying} queueOpen={queueOpen} … />',
      Preview: PlayerWindowPreview,
    },
    {
      category: 'patterns',
      name: 'Quran Player widgets',
      variants: 'Vertical · Horizontal · Card, each in white or black glass',
      description:
        'Play, pause, or seek from any variant and see the same session update in all three.',
      usage:
        '<PlayerWidget variant="vertical" onOpenPlayer={openNowPlaying} />',
      Preview: PlayerWidgetPreview,
    },
  ],
} as const;
