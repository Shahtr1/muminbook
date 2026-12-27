import { Box } from '@chakra-ui/react';
import { useColorModeValue } from '@muminbook/web/ui/theme/ColorMode';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import system from '@muminbook/web/ui/theme/system';
import './compassDial.css';

const cardinals = ['N', 'E', 'S', 'W'];

export function CompassDial({
  bearing,
  heading,
}: {
  bearing?: number;
  heading?: number;
}) {
  const { surface, text, icon, brand } = useSemanticColors();
  const accent = useColorModeValue(brand.dark, brand.primary);
  const color = (token: string) => system.token.var(`colors.${token}`, token);
  return (
    <Box
      className="dashboard-compass"
      aria-hidden="true"
      css={{
        '--compass-light': color(surface.elevated),
        '--compass-surface': color(surface.base),
        '--compass-rim-highlight': color(surface.subtle),
        '--compass-shadow': color(text.primary),
        '--compass-markings': color(icon.default),
        '--compass-accent': color(accent),
      }}
    >
      <div
        className="dashboard-compass-face"
        style={{ transform: `rotate(${-(heading ?? 0)}deg)` }}
      >
        {cardinals.map((direction) => (
          <span
            key={direction}
            data-direction={direction}
            style={{ rotate: `${heading ?? 0}deg` }}
          >
            {direction}
          </span>
        ))}
      </div>
      <div className="dashboard-compass-hub" />
      {bearing !== undefined && (
        <div
          className="dashboard-compass-needle"
          style={{ transform: `rotate(${bearing - (heading ?? 0)}deg)` }}
        />
      )}
    </Box>
  );
}
