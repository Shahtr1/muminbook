import spacings from '@/ui/theme/spacings';
import { useWindows } from '@/features/suhuf/hooks/useWindows';

export const useReadingLayoutConfig = () => {
  const { windows = [] } = useWindows();

  const navbarHeight = parseInt(spacings.space['navbar-height']);
  const breadcrumbHeight = 40;

  const viewSwitchHeight = parseInt(
    spacings.sizes['reading-view-switch-height']
  );

  const totalHeaderOffset =
    navbarHeight +
    breadcrumbHeight +
    viewSwitchHeight +
    parseInt(windows.length > 0 ? spacings.sizes['win-manager-height'] : '0');

  const sidebarWidth = spacings.space['sidebar-width'];

  return {
    breadcrumbHeight,
    totalHeaderOffset,
    sidebarWidth,
  };
};
