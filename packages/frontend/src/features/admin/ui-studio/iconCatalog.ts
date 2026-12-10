import { ArabicEnglishSVG } from '@/ui/icons/ArabicEnglishSVG';
import { BellSVG } from '@/ui/icons/BellSVG';
import { BookSVG } from '@/ui/icons/BookSVG';
import * as chakraIcons from '@/ui/icons/chakraIcons';
import { DashboardSVG } from '@/ui/icons/DashboardSVG';
import { FamilyTreeSVG } from '@/ui/icons/FamilyTreeSVG';
import { FeaturesSVG } from '@/ui/icons/FeaturesSVG';
import { FemaleSVG } from '@/ui/icons/FemaleSVG';
import { FileSVG } from '@/ui/icons/FileSVG';
import { FolderSVG } from '@/ui/icons/FolderSVG';
import { MaleSVG } from '@/ui/icons/MaleSVG';
import { QuranSVG } from '@/ui/icons/QuranSVG';
import { ReadingSVG } from '@/ui/icons/ReadingSVG';
import { SidebarBottomSVG } from '@/ui/icons/sidebar/SidebarBottomSVG';
import { SidebarLeftSVG } from '@/ui/icons/sidebar/SidebarLeftSVG';
import { SidebarRightSVG } from '@/ui/icons/sidebar/SidebarRightSVG';
import { SplitHorizontalSVG } from '@/ui/icons/sidebar/SplitHorizontalSVG';
import { SplitVerticalSVG } from '@/ui/icons/sidebar/SplitVerticalSVG';
import { StorySVG } from '@/ui/icons/StorySVG';
import { TrashSVG } from '@/ui/icons/TrashSVG';
import { createElement, lazy } from 'react';
import { matchesSearch } from './catalog';
import { UiStudioSVG } from '../../../ui/icons/UiStudioSVG';

// Load the large illustrations only when the icon gallery renders them.
const CardSVG = lazy(async () => {
  const { CardSVG } = await import('@/ui/icons/CardSVG');
  return { default: CardSVG };
});
const AyatSVG = lazy(async () => {
  const { AyatSVG } = await import('@/ui/icons/frames/AyatSVG');
  return { default: AyatSVG };
});
const SurahSVG = lazy(async () => {
  const { SurahSVG } = await import('@/ui/icons/frames/SurahSVG');
  return { default: SurahSVG };
});

const FullTrashSVG = (props: Parameters<typeof TrashSVG>[0]) =>
  createElement(TrashSVG, { ...props, empty: false });

const appIcons = {
  ArabicEnglishSVG,
  AyatSVG,
  BellSVG,
  BookSVG,
  CardSVG,
  DashboardSVG,
  FamilyTreeSVG,
  FeaturesSVG,
  FemaleSVG,
  FileSVG,
  FolderSVG,
  MaleSVG,
  QuranSVG,
  ReadingSVG,
  SidebarBottomSVG,
  SidebarLeftSVG,
  SidebarRightSVG,
  SplitHorizontalSVG,
  SplitVerticalSVG,
  StorySVG,
  SurahSVG,
  TrashSVG,
  'TrashSVG (full)': FullTrashSVG,
  UiStudioSVG,
};

const icons = [
  ...Object.entries(appIcons).map(([name, Icon]) => ({ name, app: Icon })),
  ...Object.entries(chakraIcons).map(([name, Icon]) => ({
    name,
    chakra: Icon,
  })),
].sort((a, b) => a.name.localeCompare(b.name));

export function findIcons(query: string) {
  return icons.filter(({ name }) =>
    matchesSearch(
      query,
      'icons',
      name,
      name.replace(/([a-z])([A-Z])/g, '$1 $2')
    )
  );
}
