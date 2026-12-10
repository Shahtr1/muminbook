import { Image } from '@chakra-ui/react';
import type { IconProps } from '@/ui/icons/SVG';

export const suhufLogoSrc = '/images/logos/suhuf-logo.png';

export function SuhufLogo({
  dimensions = '25px',
}: Pick<IconProps, 'dimensions'>) {
  return (
    <Image src={suhufLogoSrc} alt="" boxSize={dimensions} objectFit="contain" />
  );
}
