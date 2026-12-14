import { FeaturesSVG } from '@muminbook/web/ui/icons/FeaturesSVG';
import { DashboardSVG } from '@muminbook/web/ui/icons/DashboardSVG';
import { UiStudioSVG } from '@muminbook/web/ui/icons/UiStudioSVG';
import { GroupSVG } from '@muminbook/web/ui/icons/GroupSVG';
import { QuranSVG } from '@muminbook/web/ui/icons/QuranSVG';

export const adminData = () => [
  {
    id: 'superboard',
    label: 'Superboard',
    icon: DashboardSVG,
    link: '/admin/superboard',
  },
  {
    id: 'users',
    label: 'Users',
    icon: GroupSVG,
    link: '/admin/users',
    asLink: true,
  },
  {
    id: 'quran-sync',
    label: 'Quran sync',
    icon: QuranSVG,
    link: '/admin/quran-sync',
    asLink: true,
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
