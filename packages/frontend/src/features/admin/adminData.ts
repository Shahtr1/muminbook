import { FeaturesSVG } from '@/ui/icons/FeaturesSVG';
import { DashboardSVG } from '@/ui/icons/DashboardSVG';
import { UiStudioSVG } from '../../ui/icons/UiStudioSVG';

export const adminData = () => [
  {
    id: 'superboard',
    label: 'Superboard',
    icon: DashboardSVG,
    link: '/admin/superboard',
  },
  {
    id: 'ui-studio',
    label: 'UI Studio',
    icon: UiStudioSVG,
    link: '/admin/ui-studio',
    asLink: true,
  },
  {
    id: 'features',
    label: 'Features',
    icon: FeaturesSVG,
    link: '/admin/features',
    items: [
      {
        id: 'family-tree',
        label: 'Family Tree',
        link: '/admin/features/family-tree',
      },
    ],
  },
];
