import { UiStudio, type StudioContributions } from '@muminbook/admin/studio';
import { explorerStudio } from '@muminbook/explorer/studio';
import { suhufStudio } from '@muminbook/suhuf/studio';
import { playerStudio } from '@muminbook/player/studio';
import { playerName } from '@muminbook/player';
import { MuminbookMark } from '@/app/icons/MuminbookMark';
import { PrayerLantern } from '@/features/prayers/icons/PrayerLantern';
import { ImageLoadingPreview } from './ImageLoadingPreview';
import {
  DashboardAppTilePreview,
  FileTreePreview,
  PrayerShortcutPreview,
} from './StudioPatterns';
import { WindowTabBarPreview } from './WindowTabBarPreview';

const contributions = {
  tokens: [...suhufStudio.tokens, ...playerStudio.tokens],
  icons: [
    {
      name: 'Muminbook mark',
      app: MuminbookMark,
      useOriginalColors: true,
      searchTerms: 'logo app loader',
    },
    {
      name: 'Prayer lantern',
      app: PrayerLantern,
      searchTerms: 'prayer adhan azan crescent dashboard',
    },
    ...suhufStudio.icons,
    ...playerStudio.icons,
  ],
  specimens: [
    {
      category: 'patterns',
      name: 'Dashboard app tile',
      variants: `Muminbook brand ${playerName} mark in light and dark mode`,
      description: 'Open a window from the dashboard using the tile.',
      usage:
        '<DashboardAppTile title={app.name} onOpen={open}><app.icon activeColor={brand.primary} /></DashboardAppTile>',
      Preview: DashboardAppTilePreview,
    },
    {
      category: 'patterns',
      name: 'Adhan Time',
      variants: 'Compact sign-in shortcut · dashboard tile',
      description:
        'Preview the labeled dashboard tile and the sign-in shortcut with its label below the lantern.',
      usage: '<PrayerShortcutLink layout="tile" nextPrayer={nextPrayer} />',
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
      variants: `Suhuf · ${playerName} · Active · inactive · opening · rename · delete`,
      description: `Switch between Suhuf and ${playerName} to compare their headers. Scroll the tab bar to see the active window stay visible, or try renaming and closing tabs.`,
      usage:
        '<WindowTabBar tabs={tabs} activeWindowId={id} onOpen={open} onClose={close} />',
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
    ...explorerStudio.specimens,
    ...playerStudio.specimens,
  ],
} satisfies StudioContributions;

export default function UiStudioRoute() {
  return <UiStudio contributions={contributions} />;
}
