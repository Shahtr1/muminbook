import { Box } from '@chakra-ui/react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import {
  playerMarkGlass,
  playerMarkReflection,
  playerPalette,
} from '../playerColors';
import { LuHeadphones } from './PlayerIcons';

type MarkProps = Pick<IconProps, 'dimensions' | 'activeColor'>;

export function PlayerGlyph({ dimensions }: Pick<IconProps, 'dimensions'>) {
  return <LuHeadphones aria-hidden="true" size={dimensions} />;
}

export function PlayerMark({
  dimensions = '24px',
  activeColor,
  mode,
}: MarkProps & { mode?: 'light' | 'dark' }) {
  const { colorMode } = useColorMode();
  const dark = (mode ?? colorMode) === 'dark';
  const foreground =
    activeColor ??
    (dark ? playerPalette.accent.dark : playerPalette.content.dark);
  return (
    <Box
      as="span"
      aria-hidden="true"
      display="inline-grid"
      placeItems="center"
      boxSize={dimensions}
      css={playerMarkGlass}
      color={foreground}
      bg={
        activeColor
          ? 'color-mix(in srgb, currentColor 14%, transparent)'
          : dark
            ? playerPalette.content.dark
            : playerPalette.control.light
      }
      bgImage={playerMarkReflection[dark ? 'dark' : 'light']}
      borderColor={
        activeColor
          ? 'color-mix(in srgb, currentColor 28%, transparent)'
          : dark
            ? playerPalette.divider.dark
            : playerPalette.control.light
      }
      flexShrink={0}
    >
      <PlayerGlyph dimensions="60%" />
    </Box>
  );
}
