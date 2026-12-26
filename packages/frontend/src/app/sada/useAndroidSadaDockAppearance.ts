import {
  suhufWindowAppearance,
  useSuhufPlaybackAppearance,
} from '@muminbook/suhuf';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import type { CSSProperties } from 'react';

export function useAndroidSadaDockAppearance(): CSSProperties {
  const { palette } = useSuhufPlaybackAppearance();
  const { colorMode } = useColorMode();
  const colors = suhufWindowAppearance.colors;
  return {
    '--sada-glass-background': colors.content[colorMode],
    '--sada-dockBorder': colors.gutter[colorMode],
    '--sada-dockTrack': colors.iconHover[colorMode],
    '--sada-accent': palette.accent,
    '--sada-control': palette.control,
    '--sada-controlText': palette.controlText,
    '--sada-focus': palette.focus,
    '--sada-iconActive': colors.iconActive[colorMode],
    '--sada-iconHover': colors.iconHover[colorMode],
    '--sada-muted': palette.muted,
    '--playback-focus': palette.focus,
    '--playback-accent': palette.control,
    '--playback-seek-accent': palette.accent,
    '--playback-primary-text': palette.controlText,
    '--playback-secondary-text': palette.muted,
    '--playback-hover': colors.iconHover[colorMode],
    color: colors.iconActive[colorMode],
  } as CSSProperties;
}
