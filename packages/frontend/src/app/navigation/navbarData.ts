import { DashboardSVG } from '@muminbook/web/ui/icons/DashboardSVG';
import { ReadingSVG } from '@muminbook/web/ui/icons/ReadingSVG';
import { FeaturesSVG } from '@muminbook/web/ui/icons/FeaturesSVG';
import { BellSVG } from '@muminbook/web/ui/icons/BellSVG';
import { FemaleSVG } from '@muminbook/web/ui/icons/FemaleSVG';
import { MaleSVG } from '@muminbook/web/ui/icons/MaleSVG';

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
