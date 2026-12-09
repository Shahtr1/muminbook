import { SuhufLogo, suhufLogoSrc } from './components/SuhufLogo';
import type { WindowTabAppearance } from '@/app/windows/types';
import type { WindowAppearance } from '@/ui/theme/WindowAppearanceContext';

export const suhufActiveAccent = 'brand.500';

export const suhufIdentity = {
  name: 'Suhuf',
  icon: SuhufLogo,
  accent: { light: 'brand.700', dark: 'brand.200' },
};

export const suhufWindowAppearance = {
  loadingLogoSrc: suhufLogoSrc,
  controlStyle: 'editor',
  input: { variant: 'wn' },
  colors: {
    frame: { light: 'wn.bg.light', dark: 'wn.bg.dark' },
    content: { light: 'wn.bg_content.light', dark: 'wn.bg_content.dark' },
    icon: { light: 'wn.icon.light', dark: 'wn.icon.dark' },
    iconHover: { light: 'wn.icon.hover.light', dark: 'wn.icon.hover.dark' },
    iconActive: { light: 'wn.bold.light', dark: 'wn.bold.dark' },
    gutter: { light: 'wn.gutter.light', dark: 'wn.gutter.dark' },
  },
} satisfies WindowAppearance;

export const suhufTabAppearance = {
  activeStyles: {
    borderTopWidth: '1px',
    borderTopColor: { base: 'gray.300', _dark: 'whiteAlpha.500' },
    borderBottomWidth: '2px',
    borderBottomColor: suhufActiveAccent,
  },
} satisfies WindowTabAppearance;
