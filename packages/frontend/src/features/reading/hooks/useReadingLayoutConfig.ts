import spacings from '@/ui/theme/spacings';
import { useBreakpointValue } from '@chakra-ui/react';
import { useWindows } from '@/features/suhuf/hooks/useWindows';

export const useReadingLayoutConfig = () => {
  const { windows = [] } = useWindows();

  const navbarHeight = parseInt(spacings.space['navbar-height']);
  const breadcrumbHeight = 40;

  const readingPaddingTop = parseInt(
    useBreakpointValue({
      base: spacings.space['reading-layout-padding-top-sm'],
      sm: spacings.space['reading-layout-padding-top-lg'],
    }) || '0'
  );

  const readingHeaderHeight = parseInt(
    useBreakpointValue({
      base: spacings.space['reading-header-sm'],
      sm: spacings.space['reading-header-lg'],
    }) || '0'
  );

  const totalHeaderOffset =
    navbarHeight +
    breadcrumbHeight +
    readingPaddingTop +
    readingHeaderHeight +
    parseInt(windows.length > 0 ? spacings.sizes['win-manager-height'] : '0');

  const sidebarWidth = spacings.space['sidebar-width'];

  return {
    breadcrumbHeight,
    readingPaddingTop,
    readingHeaderHeight,
    totalHeaderOffset,
    sidebarWidth,
  };
};
