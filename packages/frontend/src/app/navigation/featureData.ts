import { FamilyTreeSVG } from '@/ui/icons/FamilyTreeSVG';
import { SuhufSVG } from '@/ui/icons/SuhufSVG';
import { useOpenSuhuf } from '@/features/suhuf/hooks/useOpenSuhuf';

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
      label: 'Suhuf',
      icon: SuhufSVG,
      action: openSuhuf,
    },
  ];
};
