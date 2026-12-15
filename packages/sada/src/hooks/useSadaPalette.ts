import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import type { CSSProperties } from 'react';
import { sadaGlassBackground, sadaPalette } from '../sadaColors';

export type SadaPaletteOverrides = Partial<
  Record<keyof typeof sadaPalette, string>
>;

function createPaletteStyles(
  mode: 'light' | 'dark',
  overrides?: SadaPaletteOverrides
): CSSProperties & { '--sada-glass-background': string } {
  return {
    colorScheme: mode,
    '--sada-glass-background': sadaGlassBackground(mode),
    ...Object.fromEntries(
      Object.entries(sadaPalette).map(([role, colors]) => [
        `--sada-${role}`,
        overrides?.[role as keyof typeof sadaPalette] ?? colors[mode],
      ])
    ),
  };
}

const palettes = {
  light: createPaletteStyles('light'),
  dark: createPaletteStyles('dark'),
};

export function useSadaPalette(overrides?: SadaPaletteOverrides) {
  const { colorMode } = useColorMode();
  return overrides
    ? createPaletteStyles(colorMode, overrides)
    : palettes[colorMode];
}
