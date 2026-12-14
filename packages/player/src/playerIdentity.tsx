import type { WindowAppearance } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import type { WindowTabAppearance } from '@muminbook/web/ui/theme/WindowTabAppearance';
import { PlayerWindowBrand } from './components/PlayerWindowBrand';
import { PlayerGlyph, PlayerMark } from './icons/PlayerMark';
import { playerName } from './playerName';
import {
  playerColor,
  playerMarkGlass,
  playerMarkReflection,
  playerPalette,
} from './playerColors';

export const playerIdentity = {
  name: playerName,
  icon: PlayerMark,
  tabIcon: PlayerGlyph,
  accent: playerPalette.accent,
};

const overlay = {
  bg: playerColor('content'),
  color: playerColor('iconActive'),
  borderColor: playerColor('divider'),
  borderWidth: '1px',
  boxShadow: 'lg',
} as const;

const headerCapsule = {
  bg: playerColor('libraryTint'),
  borderWidth: '1px',
  borderColor: playerColor('dockBorder'),
  borderRadius: 'full',
  px: '1',
  gap: '1',
  alignItems: 'center',
} as const;

export const playerWindowAppearance = {
  colors: {
    frame: playerPalette.frame,
    content: playerPalette.content,
    divider: playerPalette.divider,
    icon: playerPalette.icon,
    iconHover: playerPalette.iconHover,
    iconActive: playerPalette.iconActive,
  },
  input: {
    variant: 'outline',
    css: {
      '--window-input-background': playerColor('content'),
      '--window-input-focus-border': playerColor('focus'),
      color: playerColor('iconActive'),
      borderColor: playerColor('divider'),
      borderRadius: 'full',
      _placeholder: { color: playerColor('muted') },
    },
  },
  searchAdornmentColor: playerColor('muted'),
  searchActionStyles: {
    color: playerColor('icon'),
    focusRingColor: playerColor('focus'),
    _hover: { bg: playerColor('iconHover'), color: playerColor('iconActive') },
    _active: { bg: playerColor('iconHover'), color: playerColor('iconActive') },
  },
  header: {
    homeMark: PlayerWindowBrand,
    fullNavigationMinWidth: 660,
    appearanceToggleColor: playerColor('accent'),
    styles: {
      '--window-header-height': { base: '54px', md: '60px' },
      minH: 'var(--window-header-height)',
      flexShrink: 0,
      px: { base: '2', md: '5' },
      bgImage: {
        base: `linear-gradient(110deg, ${playerPalette.markTop.light}, ${playerPalette.content.light} 48%, ${playerPalette.dockEnd.light})`,
        _dark: `linear-gradient(110deg, ${playerPalette.markTop.dark}, ${playerPalette.content.dark} 48%, ${playerPalette.frame.dark})`,
      },
      borderBottomColor: playerColor('dockBorder'),
      boxShadow: {
        base: `inset 0 1px 0 ${playerPalette.rim.light}`,
        _dark: `inset 0 1px 0 ${playerPalette.rim.dark}`,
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
        color: playerColor('iconActive'),
      },
      '& [data-window-header-menu]': {
        ...headerCapsule,
        display: 'flex',
        flexShrink: 0,
        minH: '36px',
        '& :is(button, p)': {
          borderRadius: 'full',
          px: '1.5',
          _hover: { bg: playerColor('iconHover') },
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
    content: {
      ...overlay,
      '--window-menu-background': playerColor('content'),
      borderRadius: 'lg',
    },
    item: { _highlighted: { bg: playerColor('iconHover') } },
    labelColor: playerColor('iconActive'),
  },
  popover: overlay,
} satisfies WindowAppearance;

export const playerTabAppearance = {
  styles: {
    '& [data-window-tab-open]': { color: playerColor('iconActive') },
  },
  activeStyles: { borderTopColor: playerColor('accent') },
  iconStyles: {
    ...playerMarkGlass,
    color: playerColor('accent'),
    bg: playerColor('content'),
    bgImage: {
      base: playerMarkReflection.light,
      _dark: playerMarkReflection.dark,
    },
    borderColor: playerColor('divider'),
  },
  iconSize: '14px',
  tooltipStyles: overlay,
  closeDialogStyles: overlay,
} satisfies WindowTabAppearance;
