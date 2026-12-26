import { Image, type ImageProps } from '@chakra-ui/react';
import logo from './logo-with-image.png?inline';

export function MuminbookWordmark(props: Omit<ImageProps, 'src' | 'alt'>) {
  return (
    <Image
      w="150px"
      h="auto"
      fit="contain"
      {...props}
      src={logo}
      alt="Muminbook Logo"
    />
  );
}
