import system from '@muminbook/web/ui/theme/system';

export const suhufActiveAccent = system.token('colors.brand.500');

export const suhufAnnotationBackgrounds = {
  highlight: 'rgba(241, 201, 90, .42)',
  comment: 'rgba(234, 128, 42, .42)',
};

export const suhufColors = {
  frame: { light: '#e5e5e5', dark: '#181818' },
  content: { light: '#ffffff', dark: '#1f1f1f' },
  gutter: { light: '#d6d6d6', dark: '#3f3f3f' },
  icon: { light: '#616161', dark: '#868686' },
  iconHover: { light: '#d7d6d6', dark: '#3b3b3b' },
  sidebarHover: { light: '#dedede', dark: '#292929' },
  iconActive: { light: '#1f1f1f', dark: '#d7d7d7' },
  scrollbarThumb: { light: '#7e838a', dark: '#747980' },
  scrollbarHover: { light: '#646a71', dark: '#91969e' },
  scrollbarActive: { light: suhufActiveAccent, dark: suhufActiveAccent },
};

export const suhufAyahBackgrounds = {
  hover: {
    base: suhufColors.sidebarHover.light,
    _dark: suhufColors.sidebarHover.dark,
  },
  selected: {
    base: suhufColors.iconHover.light,
    _dark: suhufColors.iconHover.dark,
  },
};

export const suhufConnectionTargetColor = {
  base: 'brand.700',
  _dark: 'brand.200',
};
export const suhufBookTargetStyles = {
  '& [data-reading-selected-passage] [data-reading-text]': {
    color: suhufConnectionTargetColor,
  },
};
