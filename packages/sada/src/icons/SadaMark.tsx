import { Box } from '@chakra-ui/react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import { sadaMarkGlass, sadaMarkReflection, sadaPalette } from '../sadaColors';
import { LuHeadphones } from './SadaIcons';

type MarkProps = Pick<IconProps, 'dimensions' | 'activeColor'>;

export function SadaGlyph({ dimensions }: Pick<IconProps, 'dimensions'>) {
  return <LuHeadphones aria-hidden="true" size={dimensions} />;
}

export function SadaMark({
  dimensions = '24px',
  activeColor,
  mode,
}: MarkProps & { mode?: 'light' | 'dark' }) {
  const { colorMode } = useColorMode();
  const dark = (mode ?? colorMode) === 'dark';
  const foreground =
    activeColor ?? (dark ? sadaPalette.accent.dark : sadaPalette.content.dark);
  return (
    <Box
      as="span"
      aria-hidden="true"
      display="inline-grid"
      placeItems="center"
      boxSize={dimensions}
      css={sadaMarkGlass}
      color={foreground}
      bg={
        activeColor
          ? 'color-mix(in srgb, currentColor 14%, transparent)'
          : dark
            ? sadaPalette.content.dark
            : sadaPalette.control.light
      }
      bgImage={sadaMarkReflection[dark ? 'dark' : 'light']}
      borderColor={
        activeColor
          ? 'color-mix(in srgb, currentColor 28%, transparent)'
          : dark
            ? sadaPalette.divider.dark
            : sadaPalette.control.light
      }
      flexShrink={0}
    >
      <SadaGlyph dimensions="60%" />
    </Box>
  );
}
