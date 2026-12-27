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
  const face = useColorModeValue(surface.base, surface.elevated);
  const accent = useColorModeValue(brand.dark, brand.primary);
  const needle = heading ?? bearing;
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
        '--compass-bearing': `${bearing ?? 0}deg`,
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
