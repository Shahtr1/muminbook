import { SuhufLogo } from './components/icons/SuhufLogo';
import { SuhufNavigationIcon } from './components/icons/SuhufNavigationIcon';
import type { WindowTabAppearance } from '@muminbook/web/ui/theme/WindowTabAppearance';
import type { WindowAppearance } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { suhufActiveAccent, suhufColors } from './suhufColors';
import type { FileTreeAppearance } from '@muminbook/web/ui/file-tree/FileTree';

export { suhufActiveAccent };

const sidebarRowBackground = {
  base: suhufColors.iconHover.light,
  _dark: suhufColors.iconHover.dark,
};

export const suhufSidebarHover = {
  base: suhufColors.sidebarHover.light,
  _dark: suhufColors.sidebarHover.dark,
};

export const suhufBookTreeAppearance = {
  folderIconSize: '14px',
  fileIconSize: '15px',
  labelSize: 'text13',
  nativeLabelTooltip: true,
  outlineFolders: true,
  branchColor: 'border',
  activeColor: 'currentColor',
  activeBackground: sidebarRowBackground,
  loadingBackground: suhufSidebarHover,
  hoverColor: { base: suhufColors.iconActive.light, _dark: 'active.dark' },
  rowHeight: 36,
  row: {
    borderRadius: 'sm',
    _hover: { bg: suhufSidebarHover },
  },
} satisfies FileTreeAppearance;

export const suhufFileTreeAppearance = {
  ...suhufBookTreeAppearance,
  fileIndent: '16px',
} satisfies FileTreeAppearance;

export const suhufIdentity = {
  name: 'Suhuf',
  icon: SuhufLogo,
  tabIcon: SuhufNavigationIcon,
  accent: { light: 'brand.700', dark: 'brand.200' },
};

export const suhufOverlayStyles = {
  bg: { base: suhufColors.frame.light, _dark: suhufColors.frame.dark },
  borderWidth: 0,
  borderRadius: 'sm',
  boxShadow: 'md',
} satisfies NonNullable<WindowAppearance['popover']>;

export const suhufWindowAppearance = {
  popover: {
    ...suhufOverlayStyles,
    '--popover-bg': suhufOverlayStyles.bg,
    borderWidth: '1px',
    borderColor: 'border',
  },
  closeDialog: {
    ...suhufOverlayStyles,
    '--dialog-background': suhufOverlayStyles.bg,
    borderWidth: '1px',
    borderColor: 'border',
  },
  readerRail: {
    surface: {
      w: '30px',
      bg: suhufOverlayStyles.bg,
      borderWidth: '1px',
      borderColor: 'border',
      gap: 2,
      py: 2,
    },
    button: {
      w: '80%',
      h: '20px',
      borderRadius: 'sm',
      focusVisibleRing: 'inside',
      cursor: 'pointer',
    },
  },
  input: {
    variant: 'outline',
    css: {
      '--window-input-background': {
        base: suhufColors.content.light,
        _dark: suhufColors.content.dark,
      },
      '--window-input-focus-border': suhufActiveAccent,
    },
  },
  menu: {
    variant: 'plain',
    content: {
      ...suhufOverlayStyles,
      '--window-menu-background': {
        base: suhufColors.frame.light,
        _dark: suhufColors.frame.dark,
      },
      minW: '120px',
      p: 0,
    },
    item: {
      p: 0,
      borderRadius: 'none',
      _highlighted: {
        bg: {
          base: suhufColors.iconHover.light,
          _dark: suhufColors.iconHover.dark,
        },
      },
    },
    labelColor: {
      base: suhufColors.iconActive.light,
      _dark: suhufColors.iconActive.dark,
    },
  },
  colors: suhufColors,
} satisfies WindowAppearance;

export const suhufTabAppearance = {
  playbackPopover: { '& .playback-transport button': { borderRadius: 'sm' } },
  audioIndicator: {
    light: `linear-gradient(90deg, ${suhufActiveAccent}, var(--chakra-colors-brand-700), ${suhufActiveAccent})`,
    dark: `linear-gradient(90deg, ${suhufActiveAccent}, var(--chakra-colors-brand-100), var(--chakra-colors-brand-400))`,
  },
  activeStyles: {
    borderTopWidth: '1px',
    borderTopColor: 'border',
    borderBottomWidth: '2px',
    borderBottomColor: suhufActiveAccent,
  },
} satisfies WindowTabAppearance;
