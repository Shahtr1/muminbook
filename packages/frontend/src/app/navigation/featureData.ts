import { FamilyTreeSVG } from '@muminbook/web/ui/icons/FamilyTreeSVG';
import { suhufIdentity, SuhufNavigationIcon } from '@muminbook/suhuf';
import { useOpenSuhuf } from '@/app/suhuf/hooks/useOpenSuhuf';
import { sadaIdentity } from '@muminbook/sada';
import { useOpenSada } from '../sada/hooks/useOpenSada';

export const featureData = ({ sidebar = false } = {}) => {
  const openSuhuf = useOpenSuhuf();
  const openSada = useOpenSada();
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
      id: 'sada',
      label: sadaIdentity.name,
      icon: sadaIdentity.icon,
      windowMenuIcon: sadaIdentity.icon,
      action: openSada,
    },
  ];
};
