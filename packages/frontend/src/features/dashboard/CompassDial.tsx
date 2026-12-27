import { Box } from '@chakra-ui/react';
import { useColorModeValue } from '@muminbook/web/ui/theme/ColorMode';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import system from '@muminbook/web/ui/theme/system';
import { KaabaCompassIcon } from './icons/KaabaCompassIcon';
import './compassDial.css';

const cardinals = ['N', 'E', 'S', 'W'];

export function CompassDial({
  bearing,
  heading,
}: {
  bearing?: number;
  heading?: number;
}) {
  const { surface, icon, brand } = useSemanticColors();
  const highlight = useColorModeValue(surface.elevated, surface.subtle);
  const face = useColorModeValue(surface.base, surface.elevated);
  const accent = useColorModeValue(brand.dark, brand.primary);
  const direction =
    bearing === undefined ? undefined : bearing - (heading ?? 0);
  const color = (token: string) => system.token.var(`colors.${token}`, token);
  return (
    <Box
      className="dashboard-compass"
      aria-hidden="true"
      css={{
        '--compass-light': color(highlight),
        '--compass-surface': color(face),
        '--compass-rim-highlight': color(surface.subtle),
        '--compass-shadow': color('black'),
        '--compass-markings': color(icon.default),
        '--compass-accent': color(accent),
        '--compass-angle': `${direction ?? 0}deg`,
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
      {direction !== undefined && (
        <>
          <div className="dashboard-compass-needle" />
          <div className="dashboard-compass-bearing-marker">
            <KaabaCompassIcon />
          </div>
        </>
      )}
      <div className="dashboard-compass-pivot" />
    </Box>
  );
}
