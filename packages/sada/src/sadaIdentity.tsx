import type { WindowAppearance } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import type { WindowTabAppearance } from '@muminbook/web/ui/theme/WindowTabAppearance';
import { SadaWindowBrand } from './components/SadaWindowBrand';
import { SadaLoadingIcon } from './icons/SadaLoadingIcon';
import { SadaMark } from './icons/SadaMark';
import { sadaName } from './sadaName';
import {
  sadaColor,
  sadaGlassBackground,
  sadaMarkGlass,
  sadaMarkReflection,
  sadaPalette,
} from './sadaColors';

export const sadaIdentity = {
  name: sadaName,
  icon: SadaMark,
  accent: sadaPalette.accent,
};

const overlay = {
  bg: sadaColor('content'),
  color: sadaColor('iconActive'),
  borderColor: sadaColor('divider'),
  borderWidth: '1px',
  boxShadow: 'lg',
} as const;

const glassBackground = {
  base: sadaGlassBackground('light'),
  _dark: sadaGlassBackground('dark'),
} as const;

const headerCapsule = {
  bg: sadaColor('libraryTint'),
  borderWidth: '1px',
  borderColor: sadaColor('dockBorder'),
  borderRadius: 'full',
  px: '1',
  gap: '1',
  alignItems: 'center',
} as const;

export const sadaWindowAppearance = {
  loadingIcon: SadaLoadingIcon,
  loadingIndicatorColor: sadaColor('accent'),
  colors: {
    frame: sadaPalette.frame,
    content: sadaPalette.content,
    divider: sadaPalette.divider,
    icon: sadaPalette.icon,
    iconHover: sadaPalette.iconHover,
    iconActive: sadaPalette.iconActive,
  },
  input: {
    variant: 'outline',
    css: {
      '--window-input-background': sadaColor('content'),
      '--window-input-focus-border': sadaColor('focus'),
      color: sadaColor('iconActive'),
      borderColor: sadaColor('divider'),
      borderRadius: 'full',
      _placeholder: { color: sadaColor('muted') },
    },
  },
  searchAdornmentColor: sadaColor('muted'),
  searchActionStyles: {
    color: sadaColor('icon'),
    focusRingColor: sadaColor('focus'),
    _hover: { bg: sadaColor('iconHover'), color: sadaColor('iconActive') },
    _active: { bg: sadaColor('iconHover'), color: sadaColor('iconActive') },
  },
  header: {
    homeMark: SadaWindowBrand,
    fullNavigationMinWidth: 660,
    appearanceToggleColor: sadaColor('accent'),
    styles: {
      '--window-header-height': { base: '54px', md: '60px' },
      minH: 'var(--window-header-height)',
      flexShrink: 0,
      px: { base: '2', md: '5' },
      bgImage: glassBackground,
      borderBottomColor: sadaColor('dockBorder'),
      boxShadow: {
        base: `inset 0 1px 0 ${sadaPalette.rim.light}`,
        _dark: `inset 0 1px 0 ${sadaPalette.rim.dark}`,
      },
      '& [data-window-header-navigation]': {
        flex: '1 1 880px',
        gap: { base: '2', md: '3' },
        '& input': { h: '36px' },
      },
      '& [data-window-header-home]': {
        px: { base: 0, md: '1' },
        minH: '36px',
        alignItems: 'center',
        color: sadaColor('iconActive'),
      },
      '& [data-window-header-menu]': {
        ...headerCapsule,
        display: 'flex',
        flexShrink: 0,
        minH: '36px',
        '& :is(button, p)': {
          borderRadius: 'full',
          px: '1.5',
          _hover: { bg: sadaColor('iconHover') },
        },
        '& button': { minH: '28px' },
      },
      '& [data-window-header-menu][data-search-open]': {
        display: { base: 'none', md: 'flex' },
      },
      '& [data-window-header-actions]': {
        ...headerCapsule,
        h: 'auto',
        minH: '38px',
        '& > button': { boxSize: '30px', borderRadius: 'full' },
      },
    },
  },
  menu: {
    variant: 'plain',
    showItemIcons: false,
    content: {
      ...overlay,
      '--window-menu-background': sadaColor('content'),
      borderRadius: 'lg',
    },
    item: { _highlighted: { bg: sadaColor('iconHover') } },
    labelColor: sadaColor('iconActive'),
  },
  popover: overlay,
  dialog: {
    ...overlay,
    '--dialog-background': sadaColor('content'),
    '--dialog-action-bg': sadaColor('control'),
    '--dialog-action-color': sadaColor('controlText'),
    '--dialog-action-hover':
      'color-mix(in srgb, var(--dialog-action-bg), var(--dialog-action-color) 8%)',
    '--dialog-action-active':
      'color-mix(in srgb, var(--dialog-action-bg), var(--dialog-action-color) 16%)',
    borderRadius: 'lg',
    bgImage: {
      base: `linear-gradient(145deg, ${sadaPalette.markTop.light}, ${sadaPalette.content.light} 65%)`,
      _dark: `linear-gradient(145deg, ${sadaPalette.markTop.dark}, ${sadaPalette.content.dark} 65%)`,
    },
  },
} satisfies WindowAppearance;

export const sadaTabAppearance = {
  playbackPopover: {
    bgImage: glassBackground,
    backdropFilter: 'blur(22px) saturate(135%)',
    borderColor: sadaColor('dockBorder'),
    '& [data-scope="popover"][data-part="arrow"]': {
      '--arrow-background': sadaColor('dockBase'),
    },
    '& [data-scope="popover"][data-part="arrow-tip"]': {
      borderColor: sadaColor('dockBorder'),
    },
    '& .playback-transport button': { borderRadius: 'xl' },
  },
  audioIndicator: {
    light: `linear-gradient(90deg, ${sadaPalette.markText.light}, ${sadaPalette.scrollbarThumb.light}, ${sadaPalette.accent.light})`,
    dark: `linear-gradient(90deg, ${sadaPalette.focus.dark}, ${sadaPalette.accent.dark}, ${sadaPalette.focus.dark})`,
  },
  styles: {
    '& [data-window-tab-open]': { color: sadaColor('iconActive') },
  },
  activeStyles: { borderTopColor: sadaColor('accent') },
  iconStyles: {
    ...sadaMarkGlass,
    color: sadaColor('accent'),
    bg: sadaColor('content'),
    bgImage: {
      base: sadaMarkReflection.light,
      _dark: sadaMarkReflection.dark,
    },
    borderColor: sadaColor('divider'),
  },
  iconSize: '20px',
  tooltipStyles: overlay,
} satisfies WindowTabAppearance;
