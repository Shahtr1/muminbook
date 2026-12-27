import { Box } from '@chakra-ui/react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import suhufMark from './suhuf-welcome-mark.svg?inline';

export function SuhufNavigationIcon({
  activeColor = 'currentColor',
  dimensions = '25px',
}: Pick<IconProps, 'activeColor' | 'dimensions'>) {
  return (
    <Box
      as="span"
      aria-hidden="true"
      boxSize={dimensions}
      flexShrink={0}
      color={activeColor}
      bg="currentColor"
      maskImage={`url("${suhufMark}")`}
      maskPosition="center"
      maskRepeat="no-repeat"
      maskSize="contain"
    />
  );
}
