import './SuhufScrollbar.css';
import { suhufColors } from '../../suhufColors';

export const suhufScrollbarClassName = 'suhuf-scrollbar';

export const suhufScrollbarStyles = {
  '--suhuf-scrollbar-thumb': {
    base: suhufColors.scrollbarThumb.light,
    _dark: suhufColors.scrollbarThumb.dark,
  },
  '--suhuf-scrollbar-hover': {
    base: suhufColors.scrollbarHover.light,
    _dark: suhufColors.scrollbarHover.dark,
  },
  '--suhuf-scrollbar-active': {
    base: suhufColors.scrollbarActive.light,
    _dark: suhufColors.scrollbarActive.dark,
  },
} as const;
