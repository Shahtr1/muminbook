import {
  SadaPlaybackModesPreview,
  SadaWidgetPreview,
  SadaWindowPreview,
} from './components/SadaPreviews';
import { sadaIdentity, sadaWindowAppearance } from './sadaIdentity';
import { sadaPalette } from './sadaColors';
import { ReciterBackIcon } from './icons/ReciterBackIcon';
import { sadaName } from './sadaName';

export const sadaStudio = {
  tokens: Object.entries(sadaPalette).map(
    ([role, colors]) =>
      ({
        name: `sada.${role}`,
        prop: `sada.${role}`,
        value: colors.light,
        category: 'colors',
        section: 'colors',
        group: `${sadaName} palette`,
        conditions: { _dark: colors.dark },
      }) as const
  ),
  icons: [
    {
      name: `${sadaName} mark`,
      app: sadaIdentity.icon,
      useOriginalColors: true,
      searchTerms: 'Quran recitation audio waveform Arabic calligraphy window',
    },
    {
      name: `${sadaName} loading waveform`,
      app: sadaWindowAppearance.loadingIcon,
      useOriginalColors: true,
      searchTerms: 'Quran recitation audio loading window',
    },
    {
      name: 'Back to reciters',
      app: ReciterBackIcon,
    },
  ],
  specimens: [
    {
      category: 'components',
      name: `${sadaName} playback icons`,
      variants: 'Shuffle on and off · Repeat off, all, and one · Mute',
      description:
        'Use the sample controls to change playback modes and reveal their tooltips.',
      usage: '<SadaPlaybackModes />',
      Preview: SadaPlaybackModesPreview,
    },
    {
      category: 'layout',
      name: `${sadaName} window`,
      variants:
        'White glass · Black glass · Browse · Reciters · Playlists · Now Playing · Queue',
      description:
        'Switch between white and black glass, search a reciter’s recordings, and select a recording to see its buffering icon.',
      usage: '<SadaWindow nowPlaying={nowPlaying} queueOpen={queueOpen} … />',
      Preview: SadaWindowPreview,
    },
    {
      category: 'patterns',
      name: `${sadaName} widgets`,
      variants: 'Vertical · Horizontal · Card, each in white or black glass',
      description:
        'Play, pause, or seek from any variant and see the same session update in all three.',
      usage: '<SadaWidget variant="vertical" onOpenSada={openNowPlaying} />',
      Preview: SadaWidgetPreview,
    },
  ],
} as const;
