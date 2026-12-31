import { Box, chakra } from '@chakra-ui/react';
import { useColorModeValue } from '../../../ui/theme/appearance/hooks/useColorMode';
import { toArabicNumeral } from '../../formatting/toArabicNumeral';
import type { SourceAyahMarker } from '../../types';

export function AyahMarker({
  number,
  size,
  headingScale,
  compact = false,
  source,
}: {
  number: number;
  size: number;
  headingScale?: number;
  compact?: boolean;
  source?: SourceAyahMarker;
}) {
  const frame = useColorModeValue('ayat-dark.svg', 'ayat-light.svg');
  const inHeading = headingScale !== undefined;
  if (source) {
    return (
      <Box
        as="span"
        display="inline-block"
        minW={`${size}px`}
        h={`${size}px`}
        px={`${source.inlinePadding}px`}
        verticalAlign={compact ? 'baseline' : 'middle'}
        textAlign="center"
        fontFamily="IndoPakNastaleeq"
        fontSize={`${source.fontSize}px`}
        lineHeight={`${size}px`}
        userSelect="none"
      >
        <chakra.span position="relative" top={compact ? undefined : '-7px'}>
          {source.text}
        </chakra.span>
      </Box>
    );
  }

  const digits = toArabicNumeral(number);
  const fontScale =
    digits.length === 1 ? 0.8 : digits.length === 2 ? 0.7 : 0.55;
  const fitHeadingDigits = inHeading && digits.length === 3;

  return (
    <Box
      as="span"
      display="inline-block"
      userSelect="none"
      boxSize={
        inHeading ? `min(${size}px, ${9 * headingScale}cqw)` : `${size}px`
      }
      backgroundImage={inHeading ? undefined : `url(/images/frames/${frame})`}
      backgroundSize="contain"
      backgroundRepeat="no-repeat"
      backgroundPosition="center"
      verticalAlign={compact ? 'middle' : undefined}
      transform={inHeading || compact ? undefined : 'translateY(8px)'}
      position="relative"
      _before={
        inHeading
          ? {
              content: '""',
              position: 'absolute',
              inset: 0,
              bg: 'currentColor',
              mask: `url(/images/frames/${frame}) center / contain no-repeat`,
            }
          : undefined
      }
    >
      <chakra.svg
        position="absolute"
        inset={0}
        boxSize="100%"
        viewBox={`0 0 ${size} ${size}`}
        fontFamily="ArabicFont"
        aria-hidden={inHeading || undefined}
      >
        {/* The Quran font's numeral ink sits about 0.18em above its baseline. */}
        <text
          x={size / 2}
          y={size / 2}
          dy="0.18em"
          textAnchor="middle"
          direction="ltr"
          fill="currentColor"
          textLength={fitHeadingDigits ? size * 0.42 : undefined}
          lengthAdjust={fitHeadingDigits ? 'spacingAndGlyphs' : undefined}
          style={{ fontSize: Math.round(size * fontScale) }}
        >
          {digits}
        </text>
      </chakra.svg>
    </Box>
  );
}
