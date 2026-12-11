import { BsSearch } from 'react-icons/bs';
import { LibrarySidebarContent } from './LibrarySidebarContent';
import { SearchSidebarContent } from './SearchSidebarContent';
import { PersonalFilesSidebar } from './PersonalFilesSidebar';
import { ReadingSVG } from '@muminbook/web/ui/icons/ReadingSVG';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';

type SidebarIconProps = { size: number | string };

export const sidebarMenuData = [
  {
    key: 'library',
    label: 'Library',
    icon: ({ size }: SidebarIconProps) => (
      <ReadingSVG dimensions={size} activeColor="currentColor" />
    ),
    component: LibrarySidebarContent,
    description: 'Browse and open Quran readings and translations.',
  },
  {
    key: 'files',
    label: 'My Files',
    icon: ({ size }: SidebarIconProps) => (
      <FolderSVG dimensions={size} outline />
    ),
    component: PersonalFilesSidebar,
    description: 'Browse your personal files and folders.',
  },
  {
    key: 'search',
    label: 'Search',
    icon: BsSearch,
    component: SearchSidebarContent,
    description:
      'Quickly search through your files, ayahs, or notes to find what you need.',
  },
] as const;
