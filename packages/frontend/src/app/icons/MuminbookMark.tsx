import { Image, type ImageProps } from '@chakra-ui/react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import logo from './logo-image.png?inline';

export function MuminbookMark({
  dimensions,
  ...props
}: Omit<ImageProps, 'src'> & Pick<IconProps, 'dimensions'>) {
  return (
    <Image src={logo} alt="Muminbook Logo" boxSize={dimensions} {...props} />
  );
}

export function AndroidLoadingMark({
  dimensions,
}: Pick<IconProps, 'dimensions'>) {
  return <MuminbookMark dimensions={dimensions} p="4px" />;
}
