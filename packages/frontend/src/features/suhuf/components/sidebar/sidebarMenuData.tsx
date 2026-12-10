import { BsSearch } from 'react-icons/bs';
import { LibrarySidebarContent } from '@/features/suhuf/components/sidebar/LibrarySidebarContent';
import { SearchSidebarContent } from '@/features/suhuf/components/sidebar/SearchSidebarContent';
import { ResourcesTree } from '@/features/explorer/components/ResourcesTree';
import { ReadingSVG } from '@/ui/icons/ReadingSVG';
import { FolderSVG } from '@/ui/icons/FolderSVG';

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
    component: () => <ResourcesTree windowMode />,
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
