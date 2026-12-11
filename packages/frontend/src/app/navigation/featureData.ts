import { FamilyTreeSVG } from '@muminbook/web/ui/icons/FamilyTreeSVG';
import { suhufIdentity, SuhufNavigationIcon } from '@muminbook/suhuf';
import { useOpenSuhuf } from '@/app/suhuf/hooks/useOpenSuhuf';

export const featureData = ({ sidebar = false } = {}) => {
  const openSuhuf = useOpenSuhuf();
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
  ];
};
