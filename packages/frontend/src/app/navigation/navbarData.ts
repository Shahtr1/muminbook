import { DashboardSVG } from '@/ui/icons/DashboardSVG';
import { ReadingSVG } from '@/ui/icons/ReadingSVG';
import { FeaturesSVG } from '@/ui/icons/FeaturesSVG';
import { BellSVG } from '@/ui/icons/BellSVG';
import { FemaleSVG } from '@/ui/icons/FemaleSVG';
import { MaleSVG } from '@/ui/icons/MaleSVG';

export const navItems = (user) => [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: DashboardSVG,
    link: '/dashboard',
  },
  {
    id: 'library',
    label: 'Library',
    icon: ReadingSVG,
    link: '/library',
  },
  {
    id: 'features',
    label: 'Features',
    icon: FeaturesSVG,
    link: '/features',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    icon: BellSVG,
    link: 'notifications',
  },
  {
    id: 'user',
    label: 'Me',
    icon: user?.gender === 'female' ? FemaleSVG : MaleSVG,
    link: 'account',
  },
];
