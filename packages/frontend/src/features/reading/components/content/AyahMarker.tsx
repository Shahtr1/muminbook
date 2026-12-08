import { Box } from '@chakra-ui/react';
import { useColorModeValue } from '@/app/platform/ColorMode';
import { toArabicNumeral } from '@/features/reading/toArabicNumeral';

export function AyahMarker({ number, size }: { number: number; size: number }) {
  const frame = useColorModeValue('ayat-dark.svg', 'ayat-light.svg');

  return (
    <Box
      display="inline-block"
      boxSize={`${size}px`}
      backgroundImage={`url(/images/frames/${frame})`}
      backgroundSize="contain"
      backgroundRepeat="no-repeat"
      backgroundPosition="center"
      transform="translateY(8px)"
      position="relative"
    >
      <Box
        as="span"
        position="absolute"
        top="50%"
        left="50%"
        transform="translate(-50%, -58%)"
        fontSize={{ base: '20px', md: '24px' }}
      >
        {toArabicNumeral(number)}
      </Box>
    </Box>
  );
}
