import { UiStudio, type StudioContributions } from '@muminbook/admin/studio';
import { explorerStudio } from '@muminbook/explorer/studio';
import { suhufPlaybackSpecimen, suhufStudio } from '@muminbook/suhuf/studio';
import {
  suhufWindowAppearance,
  useSuhufPlaybackAppearance,
} from '@muminbook/suhuf';
import { SadaRailWidgetPreview, sadaStudio } from '@muminbook/sada/studio';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { sadaName } from '@muminbook/sada';
import { MuminbookMark } from '@/app/icons/MuminbookMark';
import { AppsIcon } from '@/app/icons/AppsIcon';
import { GamesIcon } from '@/features/games/icons/GamesIcon';
import { PrayerLantern } from '@/features/prayers/icons/PrayerLantern';
import { ImageLoadingPreview } from './ImageLoadingPreview';
import {
  CaliphMedallionPreview,
  DashboardAppTilePreview,
  DashboardCompassPreview,
  DashboardFavouriteBooksPreview,
  DashboardGreetingPreview,
  DashboardSadaPreview,
  AppsSelectorTilePreview,
  FileTreePreview,
  FamilyTreeSearchPreview,
  GamesAgeFiltersPreview,
  PrayerShortcutPreview,
  ProphetFramePreview,
} from './StudioPatterns';
import { WindowTabBarPreview } from './WindowTabBarPreview';

function StyledRecitationPreview() {
  return (
    <SadaRailWidgetPreview
      appearance={useSuhufPlaybackAppearance()}
      showOpenSada={false}
    />
  );
}

function SuhufRecitationPreview() {
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <StyledRecitationPreview />
    </WindowAppearanceContext.Provider>
  );
}

const contributions = {
  tokens: [...suhufStudio.tokens, ...sadaStudio.tokens],
  icons: [
    {
      name: 'Muminbook mark',
      app: MuminbookMark,
      useOriginalColors: true,
      searchTerms: 'logo app loader',
    },
    { name: 'Apps', app: AppsIcon, searchTerms: 'app selector launcher grid' },
    { name: 'Games', app: GamesIcon, searchTerms: 'gamepad controller' },
    {
      name: 'Prayer lantern',
      app: PrayerLantern,
      searchTerms: 'prayer adhan azan crescent dashboard',
    },
    ...suhufStudio.icons,
    ...sadaStudio.icons,
  ],
  specimens: [
    {
      category: 'patterns',
      name: 'Family Tree search',
      variants: 'Arabic and Latin-script names',
      description: 'Select a name to zoom to its node in the tree.',
      usage: '<FamilyTreeSearch members={members} onSelect={selectMember} />',
      Preview: FamilyTreeSearchPreview,
    },
    {
      category: 'patterns',
      name: 'Family Tree prophet frames',
      variants: 'Gold, red and green',
      description: 'Hover or focus a calligraphy frame to see its category.',
      usage: '<ProphetFrame tone="gold" uuid="muhammad" />',
      Preview: ProphetFramePreview,
    },
    {
      category: 'patterns',
      name: 'Family Tree caliph medallions',
      variants: 'Abu Bakr · Umar · Uthman · Ali',
      description:
        'Gold calligraphy marks the four caliph nodes in Family Tree.',
      usage: '<CaliphMedallion uuid="ali" />',
      Preview: CaliphMedallionPreview,
    },
    {
      category: 'patterns',
      name: 'Dashboard app tile',
      variants: 'Icon-only app shortcut',
      description: 'Open a window from a colored dashboard tile.',
      usage:
        '<DashboardAppTile title={app.name} tone="olive" onOpen={open}><app.icon /></DashboardAppTile>',
      Preview: DashboardAppTilePreview,
    },
    {
      category: 'patterns',
      name: 'Dashboard favourite books',
      variants:
        'Textured book spines, animated cover reveal and swipe navigation',
      description:
        'All books stay in view. Hover, focus or swipe to preview a cover.',
      usage:
        '<FavouriteBooksCard><FavouriteBookshelf books={books} onOpen={openBook} /></FavouriteBooksCard>',
      Preview: DashboardFavouriteBooksPreview,
    },
    {
      category: 'patterns',
      name: 'Dashboard greeting',
      variants: 'Arabic and English',
      description: 'The profile greeting and both calendar dates.',
      usage: '<DashboardGreeting name={name} date={date} />',
      Preview: DashboardGreetingPreview,
    },
    {
      category: 'patterns',
      name: 'Qibla compass',
      variants: 'Light and dark themes',
      description:
        'The Kaaba marker stays at its true bearing on a north-up dial. With a live heading, turn the phone until the needle meets the marker.',
      usage: '<CompassDial bearing={bearing} heading={heading} />',
      Preview: DashboardCompassPreview,
    },
    {
      category: 'patterns',
      name: 'Dashboard Sada tile',
      variants: 'Recitation controls',
      description: 'Control the current recitation or open Sada from the tile.',
      usage: '<DashboardSadaTile onOpen={openSada} />',
      Preview: DashboardSadaPreview,
    },
    {
      category: 'patterns',
      name: 'Apps selector tile',
      variants: 'Large and compact tiles · Responsive search · Sort menu',
      description:
        'Search, sort, and switch views using the toolbar shared by Apps and Games.',
      usage: '<AppTile app={app} view={view} onOpen={open} />',
      Preview: AppsSelectorTilePreview,
    },
    {
      category: 'patterns',
      name: 'Games age filters',
      variants: 'All ages · Selected age · Scroll overflow',
      description:
        'Select an age to keep it in view. Select it again to show all ages.',
      usage: '<GameAgeFilters selected={age} onChange={setAge} />',
      Preview: GamesAgeFiltersPreview,
    },
    {
      category: 'patterns',
      name: 'Adhan Time',
      variants: 'Android shortcut icons · dashboard tile',
      description:
        'Preview the dashboard tile and the glass shortcut tiles shared by Android sign-in, offline access, and connection waiting screens.',
      usage:
        '<PrayerCard title="Adhan" name={prayer} time={time}>{prayerLink}</PrayerCard>',
      Preview: PrayerShortcutPreview,
    },
    {
      category: 'layout',
      name: 'File tree',
      variants: 'Explorer folders · Suhuf compact files',
      description:
        'Browse sample folders and select a file using each app’s tree styling.',
      usage:
        '<FileTree FolderContents={ResourceFolderContents} onSelectFile={openFile} />',
      Preview: FileTreePreview,
    },
    {
      category: 'layout',
      name: 'WindowTabBar',
      variants: `Suhuf · ${sadaName} · Active · inactive · opening · audio playing · rename · delete`,
      description: `Hover over the ${sadaName} tab or open its playback controls using the arrow. Switch between apps to see the foreground app style the controls and audio signals.`,
      usage:
        '<WindowTabBar tabs={tabs} activeWindowId={id} endActions={appActions} onOpen={open} onClose={close} />',
      Preview: WindowTabBarPreview,
    },
    {
      category: 'feedback',
      name: 'ProgressiveImage',
      variants: 'Pending cover · decoded cover · web and Android loading marks',
      description:
        'Compare book covers during a simulated slow download and preview the loading marks.',
      usage: '<ProgressiveImage src={cover} alt={title} bg={coverColor} />',
      Preview: ImageLoadingPreview,
    },
    ...suhufStudio.specimens,
    { ...suhufPlaybackSpecimen, Preview: SuhufRecitationPreview },
    ...explorerStudio.specimens,
    ...sadaStudio.specimens,
  ],
} satisfies StudioContributions;

export default function UiStudioRoute() {
  return <UiStudio contributions={contributions} />;
}
