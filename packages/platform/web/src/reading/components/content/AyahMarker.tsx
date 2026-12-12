import { Box, chakra } from '@chakra-ui/react';
import { useColorModeValue } from '../../../ui/theme/ColorMode';
import { toArabicNumeral } from '../../toArabicNumeral';

export function AyahMarker({ number, size }: { number: number; size: number }) {
  const frame = useColorModeValue('ayat-dark.svg', 'ayat-light.svg');
  const digits = toArabicNumeral(number);
  const fontScale =
    digits.length === 1 ? 0.8 : digits.length === 2 ? 0.7 : 0.55;

  return (
    <Box
      as="span"
      display="inline-block"
      userSelect="none"
      boxSize={`${size}px`}
      backgroundImage={`url(/images/frames/${frame})`}
      backgroundSize="contain"
      backgroundRepeat="no-repeat"
      backgroundPosition="center"
      transform="translateY(8px)"
      position="relative"
    >
      <chakra.svg
        position="absolute"
        inset={0}
        boxSize="100%"
        viewBox={`0 0 ${size} ${size}`}
        fontFamily="ArabicFont"
      >
        {/* The Quran font's numeral ink sits about 0.18em above its baseline. */}
        <text
          x={size / 2}
          y={size / 2}
          dy="0.18em"
          textAnchor="middle"
          direction="ltr"
          fill="currentColor"
          style={{ fontSize: Math.round(size * fontScale) }}
        >
          {digits}
        </text>
      </chakra.svg>
    </Box>
  );
}
