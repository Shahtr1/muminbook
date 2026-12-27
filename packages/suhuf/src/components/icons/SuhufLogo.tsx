import { Image } from '@chakra-ui/react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';

import suhufMark from './suhuf-welcome-mark.svg?inline';

export function SuhufLogo({
  dimensions = '25px',
}: Pick<IconProps, 'dimensions'>) {
  return (
    <Image src={suhufMark} alt="" boxSize={dimensions} objectFit="contain" />
  );
}
