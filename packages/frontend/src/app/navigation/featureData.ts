import { FamilyTreeSVG } from '@muminbook/web/ui/icons/FamilyTreeSVG';
import { suhufIdentity, SuhufNavigationIcon } from '@muminbook/suhuf';
import { useOpenSuhuf } from '@/app/suhuf/hooks/useOpenSuhuf';
import { playerIdentity } from '@muminbook/player';
import { useOpenPlayer } from '../player/hooks/useOpenPlayer';

export const featureData = ({ sidebar = false } = {}) => {
  const openSuhuf = useOpenSuhuf();
  const openPlayer = useOpenPlayer();
  return [
    {
      id: 'family-tree',
      label: 'Family Tree',
      icon: FamilyTreeSVG,
      link: '/features/family-tree',
    },
    {
      id: 'suhuf',
      label: suhufIdentity.name,
      icon: sidebar ? SuhufNavigationIcon : suhufIdentity.icon,
      action: openSuhuf,
    },
    {
      id: 'player',
      label: playerIdentity.name,
      icon: playerIdentity.icon,
      windowMenuIcon: playerIdentity.icon,
      action: openPlayer,
    },
  ];
};
