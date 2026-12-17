import { BellSVG } from '@muminbook/web/ui/icons/BellSVG';
import * as chakraIcons from '@muminbook/web/ui/icons/chakraIcons';
import { DashboardSVG } from '@muminbook/web/ui/icons/DashboardSVG';
import { FamilyTreeSVG } from '@muminbook/web/ui/icons/FamilyTreeSVG';
import { FeaturesSVG } from '@muminbook/web/ui/icons/FeaturesSVG';
import { FemaleSVG } from '@muminbook/web/ui/icons/FemaleSVG';
import { FileSVG } from '@muminbook/web/ui/icons/FileSVG';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { GroupSVG } from '@muminbook/web/ui/icons/GroupSVG';
import { MaleSVG } from '@muminbook/web/ui/icons/MaleSVG';
import { QuranSVG } from '@muminbook/web/ui/icons/QuranSVG';
import { ReadingSVG } from '@muminbook/web/ui/icons/ReadingSVG';
import { SidebarBottomSVG } from '@muminbook/web/ui/icons/sidebar/SidebarBottomSVG';
import { SidebarLeftSVG } from '@muminbook/web/ui/icons/sidebar/SidebarLeftSVG';
import { SidebarRightSVG } from '@muminbook/web/ui/icons/sidebar/SidebarRightSVG';
import { SplitHorizontalSVG } from '@muminbook/web/ui/icons/sidebar/SplitHorizontalSVG';
import { SplitVerticalSVG } from '@muminbook/web/ui/icons/sidebar/SplitVerticalSVG';
import { TrashSVG } from '@muminbook/web/ui/icons/TrashSVG';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { createElement, lazy, type ComponentType } from 'react';
import { matchesSearch } from './catalog';
import { UiStudioSVG } from '@muminbook/web/ui/icons/UiStudioSVG';
import { QuranSyncSVG } from '../icons/QuranSyncSVG';

// Load the large illustrations only when the icon gallery renders them.
const CardSVG = lazy(async () => {
  const { CardSVG } = await import('@muminbook/web/ui/icons/CardSVG');
  return { default: CardSVG };
});
const AyatSVG = lazy(async () => {
  const { AyatSVG } = await import('@muminbook/web/ui/icons/frames/AyatSVG');
  return { default: AyatSVG };
});
const SurahSVG = lazy(async () => {
  const { SurahSVG } = await import('@muminbook/web/ui/icons/frames/SurahSVG');
  return { default: SurahSVG };
});

const FullTrashSVG = (props: Parameters<typeof TrashSVG>[0]) =>
  createElement(TrashSVG, { ...props, empty: false });

const appIcons = {
  AyatSVG,
  BellSVG,
  CardSVG,
  DashboardSVG,
  FamilyTreeSVG,
  FeaturesSVG,
  FemaleSVG,
  FileSVG,
  FolderSVG,
  GroupSVG,
  MaleSVG,
  QuranSVG,
  ReadingSVG,
  SidebarBottomSVG,
  SidebarLeftSVG,
  SidebarRightSVG,
  SplitHorizontalSVG,
  SplitVerticalSVG,
  SurahSVG,
  UiStudioSVG,
};

export type StudioIcon =
  | {
      name: string;
      app: ComponentType<IconProps & { monochrome?: boolean }>;
      useOriginalColors?: boolean;
      searchTerms?: string;
    }
  | { name: string; chakra: (typeof chakraIcons)[keyof typeof chakraIcons] };

const icons: StudioIcon[] = [
  ...Object.entries(appIcons).map(([name, Icon]) => ({ name, app: Icon })),
  ...Object.entries(chakraIcons).map(([name, Icon]) => ({
    name,
    chakra: Icon,
  })),
  {
    name: 'Quran sync',
    app: QuranSyncSVG,
    searchTerms: 'refresh repeat admin',
  },
  {
    name: 'Recycle bin (empty)',
    app: TrashSVG,
    useOriginalColors: true,
    searchTerms: 'trash',
  },
  {
    name: 'Recycle bin (full)',
    app: FullTrashSVG,
    useOriginalColors: true,
    searchTerms: 'trash',
  },
];

export function findIcons(
  query: string,
  contributions: readonly StudioIcon[] = []
) {
  return [...icons, ...contributions]
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter((entry) =>
      matchesSearch(
        query,
        'icons',
        entry.name,
        entry.name.replace(/([a-z])([A-Z])/g, '$1 $2'),
        'searchTerms' in entry ? (entry.searchTerms ?? '') : ''
      )
    );
}
