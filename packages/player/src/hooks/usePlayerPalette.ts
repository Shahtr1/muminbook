import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import type { CSSProperties } from 'react';
import { playerPalette } from '../playerColors';

function createPaletteStyles(mode: 'light' | 'dark'): CSSProperties {
  return {
    colorScheme: mode,
    ...Object.fromEntries(
      Object.entries(playerPalette).map(([role, colors]) => [
        `--player-${role}`,
        colors[mode],
      ])
    ),
  };
}

const palettes = {
  light: createPaletteStyles('light'),
  dark: createPaletteStyles('dark'),
};

export function usePlayerPalette() {
  const { colorMode } = useColorMode();
  return palettes[colorMode];
}
