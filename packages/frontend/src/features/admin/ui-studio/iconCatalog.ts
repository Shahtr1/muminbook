import { BellSVG } from '@muminbook/web/ui/icons/BellSVG';
import { MuminbookMark } from '@/app/icons/MuminbookMark';
import { PrayerLantern } from '@/features/prayers/icons/PrayerLantern';
import { suhufIdentity, SuhufNavigationIcon } from '@muminbook/suhuf';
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
import { createElement, lazy } from 'react';
import { matchesSearch } from './catalog';
import { UiStudioSVG } from '@muminbook/web/ui/icons/UiStudioSVG';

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

const icons = [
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
  {
    name: 'Suhuf mark',
    app: suhufIdentity.icon,
    useOriginalColors: true,
    searchTerms: 'logo app loader',
  },
  {
    name: 'Suhuf navigation icon',
    app: SuhufNavigationIcon,
    searchTerms: 'sidebar features',
  },
  ...Object.entries(appIcons).map(([name, Icon]) => ({ name, app: Icon })),
  ...Object.entries(chakraIcons).map(([name, Icon]) => ({
    name,
    chakra: Icon,
  })),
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
].sort((a, b) => a.name.localeCompare(b.name));

export function findIcons(query: string) {
  return icons.filter((entry) =>
    matchesSearch(
      query,
      'icons',
      entry.name,
      entry.name.replace(/([a-z])([A-Z])/g, '$1 $2'),
      'searchTerms' in entry ? entry.searchTerms : ''
    )
  );
}
