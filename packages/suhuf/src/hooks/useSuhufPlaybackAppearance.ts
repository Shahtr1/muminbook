import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import system from '@muminbook/web/ui/theme/system';
import { suhufIdentity, suhufOverlayStyles } from '../suhufIdentity';
import '../components/sidebar/suhufPlaybackWidget.css';

export function useSuhufPlaybackAppearance() {
  const { colorMode } = useColorMode();
  const { icon, surface, text } = useSemanticColors();
  const color = (value: string) => system.token(`colors.${value}`, value);
  const accent = color(suhufIdentity.accent[colorMode]);

  return {
    className: 'suhuf-playback-widget',
    palette: {
      accent,
      control: `color-mix(in srgb, ${accent} 14%, ${color(surface.base)})`,
      controlText: accent,
      focus: accent,
      iconActive: color(icon.active),
      iconHover: color(icon.hover),
      muted: color(text.secondary),
    },
    tooltipStyles: {
      ...suhufOverlayStyles,
      color: text.primary,
      '--tooltip-bg': suhufOverlayStyles.bg,
    },
  };
}
