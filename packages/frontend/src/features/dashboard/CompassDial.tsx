import { Box } from '@chakra-ui/react';
import { useColorModeValue } from '@muminbook/web/ui/theme/ColorMode';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import system from '@muminbook/web/ui/theme/system';
import { headingDifference } from './dashboardDirection';
import { KaabaCompassIcon } from './icons/KaabaCompassIcon';
import './compassDial.css';

const cardinals = ['N', 'E', 'S', 'W'];

export function CompassDial({
  bearing,
  heading,
  live = false,
}: {
  bearing?: number;
  heading?: number;
  live?: boolean;
}) {
  const { surface, icon, brand } = useSemanticColors();
  const face = useColorModeValue(surface.base, surface.elevated);
  const accent = useColorModeValue(brand.dark, brand.primary);
  const marker =
    bearing !== undefined && heading !== undefined
      ? headingDifference(bearing, heading)
      : bearing;
  const needle = heading !== undefined ? 0 : live ? undefined : bearing;
  const color = (token: string) => system.token.var(`colors.${token}`, token);
  return (
    <Box
      className="dashboard-compass"
      aria-hidden="true"
      dir="ltr"
      css={{
        '--compass-light': color(surface.subtle),
        '--compass-surface': color(face),
        '--compass-shadow': color('black'),
        '--compass-markings': color(icon.default),
        '--compass-accent': color(accent),
        '--compass-face-angle': `${-(heading ?? 0)}deg`,
        '--compass-bearing': `${marker ?? 0}deg`,
        '--compass-needle-angle': `${needle ?? 0}deg`,
      }}
    >
      <div className="dashboard-compass-face">
        {cardinals.map((direction) => (
          <span key={direction} data-direction={direction}>
            {direction}
          </span>
        ))}
      </div>
      {needle !== undefined && <div className="dashboard-compass-needle" />}
      {bearing !== undefined && (
        <div className="dashboard-compass-bearing-marker">
          <KaabaCompassIcon />
        </div>
      )}
      <div className="dashboard-compass-pivot" />
    </Box>
  );
}
