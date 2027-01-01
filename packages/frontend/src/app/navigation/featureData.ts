import { FamilyTreeSVG } from '@muminbook/web/ui/icons/FamilyTreeSVG';
import { AppsIcon } from '@/app/icons/AppsIcon';
import { GamesIcon } from '@/features/games/icons/GamesIcon';

export const featureData = () => [
  {
    id: 'family-tree',
    label: 'Family Tree',
    icon: FamilyTreeSVG,
    windowMenuIcon: FamilyTreeSVG,
    link: '/features/family-tree',
  },
  {
    id: 'apps',
    label: 'Apps',
    icon: AppsIcon,
    windowMenuIcon: AppsIcon,
    link: '/features/apps',
  },
  {
    id: 'games',
    label: 'Games',
    icon: GamesIcon,
    windowMenuIcon: GamesIcon,
    link: '/features/games',
    asLink: true,
  },
];
