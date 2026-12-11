import { Box, Image, type BoxProps, type ImageProps } from '@chakra-ui/react';
import { useState } from 'react';

type ProgressiveImageProps = BoxProps & {
  src: string;
  alt: string;
  fit?: ImageProps['fit'];
  loading?: ImageProps['loading'];
};

function DecodedImage({
  src,
  alt,
  fit,
  loading,
}: Pick<ProgressiveImageProps, 'src' | 'alt' | 'fit' | 'loading'>) {
  const [ready, setReady] = useState(false);

  return (
    <Image
      src={src}
      alt={alt}
      fit={fit}
      loading={loading}
      width="full"
      height="full"
      opacity={ready ? 1 : 0}
      onLoad={({ currentTarget }) => {
        void currentTarget.decode().then(
          () => setReady(true),
          () => setReady(currentTarget.naturalWidth > 0)
        );
      }}
    />
  );
}

export function ProgressiveImage({
  src,
  alt,
  fit,
  loading,
  ...frame
}: ProgressiveImageProps) {
  return (
    <Box {...frame}>
      <DecodedImage key={src} src={src} alt={alt} fit={fit} loading={loading} />
    </Box>
  );
}
