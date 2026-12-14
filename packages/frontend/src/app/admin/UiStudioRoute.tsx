import { UiStudio, type StudioContributions } from '@muminbook/admin/studio';
import { explorerStudio } from '@muminbook/explorer/studio';
import { suhufStudio } from '@muminbook/suhuf/studio';
import { MuminbookMark } from '@/app/icons/MuminbookMark';
import { PrayerLantern } from '@/features/prayers/icons/PrayerLantern';
import { ImageLoadingPreview } from './ImageLoadingPreview';
import { FileTreePreview, PrayerShortcutPreview } from './StudioPatterns';
import { WindowTabBarPreview } from './WindowTabBarPreview';

const contributions = {
  tokens: suhufStudio.tokens,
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
  ],
  specimens: [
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
      variants: 'Active · inactive · rename · delete',
      description:
        'Switch, rename, or close sample windows. The opening tab previews the spinner and disabled controls.',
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
  ],
} satisfies StudioContributions;

export default function UiStudioRoute() {
  return <UiStudio contributions={contributions} />;
}
