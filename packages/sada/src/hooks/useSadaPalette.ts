import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import type { CSSProperties } from 'react';
import { sadaPalette } from '../sadaColors';

function createPaletteStyles(mode: 'light' | 'dark'): CSSProperties {
  return {
    colorScheme: mode,
    ...Object.fromEntries(
      Object.entries(sadaPalette).map(([role, colors]) => [
        `--sada-${role}`,
        colors[mode],
      ])
    ),
  };
}

const palettes = {
  light: createPaletteStyles('light'),
  dark: createPaletteStyles('dark'),
};

export function useSadaPalette() {
  const { colorMode } = useColorMode();
  return palettes[colorMode];
}
