import { FamilyTreeSVG } from '@/ui/icons/FamilyTreeSVG';
import { suhufIdentity } from '@/features/suhuf/suhufIdentity';
import { useOpenSuhuf } from '@/app/suhuf/hooks/useOpenSuhuf';

export const featureData = () => {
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
      icon: suhufIdentity.icon,
      isWindowApp: true as const,
      action: openSuhuf,
    },
  ];
};
