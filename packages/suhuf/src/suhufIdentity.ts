import { SuhufLogo } from './components/icons/SuhufLogo';
import suhufLogoSrc from './components/icons/suhuf-logo.png?no-inline';
import type { WindowTabAppearance } from '@muminbook/web/ui/theme/WindowTabAppearance';
import type { WindowAppearance } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { suhufColors } from './suhufColors';
import type { FileTreeAppearance } from '@muminbook/web/ui/file-tree/FileTree';

export const suhufActiveAccent = 'brand.500';

export const suhufFileTreeAppearance = {
  folderIconSize: '12px',
  fileIconSize: '13px',
  labelSize: 'text12',
  tooltipVariant: 'inverted',
  showTooltipArrow: false,
} satisfies FileTreeAppearance;

export const suhufIdentity = {
  name: 'Suhuf',
  icon: SuhufLogo,
  accent: { light: 'brand.700', dark: 'brand.200' },
};

export const suhufWindowAppearance = {
  loadingLogoSrc: suhufLogoSrc,
  input: {
    variant: 'outline',
    css: {
      '--window-input-background': {
        base: suhufColors.content.light,
        _dark: suhufColors.content.dark,
      },
    },
  },
  menu: {
    variant: 'plain',
    content: {
      '--window-menu-background': {
        base: suhufColors.frame.light,
        _dark: suhufColors.frame.dark,
      },
      minW: '120px',
      p: 0,
      boxShadow: 'none',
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
  activeStyles: {
    borderTopWidth: '1px',
    borderTopColor: { base: 'gray.300', _dark: 'whiteAlpha.500' },
    borderBottomWidth: '2px',
    borderBottomColor: suhufActiveAccent,
  },
} satisfies WindowTabAppearance;
