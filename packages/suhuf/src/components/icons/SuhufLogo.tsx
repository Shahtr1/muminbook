import { Image } from '@chakra-ui/react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';

import suhufLogoSrc from './suhuf-logo.png?no-inline';

export function SuhufLogo({
  dimensions = '25px',
}: Pick<IconProps, 'dimensions'>) {
  return (
    <Image src={suhufLogoSrc} alt="" boxSize={dimensions} objectFit="contain" />
  );
}
