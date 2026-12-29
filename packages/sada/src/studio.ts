import {
  SadaAyahOverlayPreview,
  SadaDownloadsPreview,
  SadaLoaderPreview,
  SadaPlaybackModesPreview,
  SadaRailWidgetPreview,
  SadaReciterStylesPreview,
  SadaWidgetPreview,
  SadaWindowPreview,
} from './components/SadaPreviews';
import { sadaIdentity, sadaWindowAppearance } from './sadaIdentity';
import { sadaPalette } from './sadaColors';
import { ReciterBackIcon } from './icons/ReciterBackIcon';
import { sadaName } from './sadaName';

export { SadaRailWidgetPreview };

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
      category: 'patterns',
      name: 'Sada recitation styles',
      variants: 'Murattal and Mujawwad',
      description:
        'Filter reciters by reading style and open the information popover.',
      usage:
        '<SadaReciterStyles value={style} onChange={setStyle} count={count} />',
      Preview: SadaReciterStylesPreview,
    },
    {
      category: 'patterns',
      name: 'Sada Downloads',
      variants: 'Available to download, in progress, saved, and failed',
      description:
        'Start a sample download, finish or cancel it, or simulate a failure to see the cause and retry. Play the saved recitation or open its removal confirmation. Open the gear to change the mobile data setting.',
      usage: '<SadaDownloadLibrary downloads={downloads} />',
      Preview: SadaDownloadsPreview,
    },
    {
      category: 'feedback',
      name: `${sadaName} loader`,
      variants: 'Light and dark',
      description:
        'The Sada waveform and accent ring appear while the window or recitation text loads.',
      usage: '<Loader role="status" aria-label="Loading Sada" />',
      Preview: SadaLoaderPreview,
    },
    {
      category: 'patterns',
      name: `${sadaName} recitation text`,
      variants:
        'Light and dark · Active ayah and Saheeh International translation',
      description:
        'Change the ayah to preview how the visible passages move together as the recitation advances or goes back.',
      usage:
        '<SadaAyahOverlay surah={surah} current={ayah} passages={passages} />',
      Preview: SadaAyahOverlayPreview,
    },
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
        'Light and dark glass dock · Browse · Reciters · Playlists · Now Playing · Recitation list',
      description:
        'Browse Surahs, Reciters, and Playlists. Open Create playlist to filter by reciter, Surah, and style, resize the lists, and reorder the selection. See playback progress in Browse and seek or switch recordings in Now Playing. The sample selector exposes the retry state.',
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
    {
      category: 'patterns',
      name: `${sadaName} sidebar rail widget`,
      variants: 'Idle or playing · Inline controls for a narrow sidebar rail',
      description:
        'Show disabled controls while idle or play, pause, and seek. The brand-colored reference can follow the current ayah.',
      usage:
        '<SadaWidget variant="rail" showIdle onOpenSada={openNowPlaying}>{currentAyah}</SadaWidget>',
      Preview: SadaRailWidgetPreview,
    },
  ],
} as const;
