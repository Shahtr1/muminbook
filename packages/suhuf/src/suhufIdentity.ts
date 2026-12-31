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

const suhufSidebarTreeAppearance = {
  folderIconSize: '14px',
  fileIconSize: '15px',
  labelSize: 'text13',
  showTooltipArrow: false,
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

export const suhufBookTreeAppearance = {
  ...suhufSidebarTreeAppearance,
  fitWidth: true,
  fileIconSize: '20px',
  labelSize: '15px',
  rowHeight: 42,
  row: {
    ...suhufSidebarTreeAppearance.row,
    gap: '8px',
    borderRadius: 'md',
  },
} satisfies FileTreeAppearance;

export const suhufFileTreeAppearance = {
  ...suhufSidebarTreeAppearance,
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

export const suhufReadingRailWidth = { base: 34, md: 34 };
export const suhufReadingRailControlSize = { base: 30, md: 24 };
export const suhufReadingRailControlGap = { base: 4, md: 8 };

export const suhufAnnotationControlStyles = {
  '& [data-reading-flow]:has(> [data-reading-line] > [data-annotation-controls])':
    {
      // Controls are anchored to lines but can extend into the page margins.
      overflow: 'clip',
      overflowClipMargin: {
        base: `${suhufReadingRailControlSize.base * 2 + suhufReadingRailControlGap.base}px`,
        md: `${suhufReadingRailControlSize.md * 2 + suhufReadingRailControlGap.md}px`,
      },
    },
};

export const suhufWindowAppearance = {
  header: {
    styles: {
      // Keep every window action visible with the right history toggle.
      mdDown: {
        '--window-header-icon-size':
          'min(22px, var(--window-header-control-width))',
        '--window-header-control-gap':
          'clamp(2px, calc((100vw - 300px) / 30), 4px)',
        '--window-header-control-width':
          'clamp(20px, calc((100vw - 33px - 12 * var(--window-header-control-gap)) / 13), 32px)',
        gap: 'var(--window-header-control-gap)',
        pr: 1,
        '& [data-window-header-navigation]': { pr: 0 },
        '&:not([data-window-header-search-open]) [data-window-header-navigation]':
          {
            flex: '0 0 auto',
          },
      },
    },
  },
  popover: {
    ...suhufOverlayStyles,
    '--popover-bg': suhufOverlayStyles.bg,
    borderWidth: '1px',
    borderColor: 'border',
  },
  dialog: {
    ...suhufOverlayStyles,
    '--dialog-background': suhufOverlayStyles.bg,
    borderWidth: '1px',
    borderColor: 'border',
  },
  readerRail: {
    surface: {
      w: {
        base: `${suhufReadingRailWidth.base}px`,
        md: `${suhufReadingRailWidth.md}px`,
      },
      bg: suhufOverlayStyles.bg,
      borderWidth: '1px',
      borderColor: 'border',
      gap: {
        base: `${suhufReadingRailControlGap.base}px`,
        md: `${suhufReadingRailControlGap.md}px`,
      },
      overflowY: { mdDown: 'auto' },
      py: { base: 1, md: 2 },
    },
    button: {
      w: { base: 'calc(100% - 4px)', md: '80%' },
      h: {
        base: `${suhufReadingRailControlSize.base}px`,
        md: `${suhufReadingRailControlSize.md}px`,
      },
      minH: { mdDown: `${suhufReadingRailControlSize.base}px` },
      flexShrink: { mdDown: 0 },
      '& svg': { boxSize: { base: '13px', md: '15px' } },
      borderRadius: 'sm',
      focusVisibleRing: 'inside',
      cursor: 'pointer',
    },
    horizontalButton: {
      w: { md: '32px' },
      h: { md: '32px' },
    },
    labelFontSize: { base: '12px', md: '14px' },
    passageNumberFontSize: { base: '10px', md: '12px' },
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
    showItemIcons: false,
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
  activeStyles: { borderTopColor: suhufActiveAccent },
} satisfies WindowTabAppearance;
