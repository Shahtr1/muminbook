import { Box, chakra } from '@chakra-ui/react';
import { useColorModeValue } from '../../../ui/theme/ColorMode';
import { SurahTitleFrame } from '../../icons/SurahTitleFrame';
import { AyahMarker } from './AyahMarker';

export function SurahHeader({
  name,
  surah,
  juz,
}: {
  name: string;
  surah?: number;
  juz?: number;
}) {
  const ink = useColorModeValue('black', 'white');
  return (
    <Box
      position="relative"
      w="min(100%, 328px)"
      h="100%"
      mx="auto"
      color={ink}
      css={{ containerType: 'inline-size' }}
      dir="ltr"
    >
      <SurahTitleFrame />
      <Box
        position="absolute"
        inset="50% 13% auto"
        transform="translateY(-50%)"
        display="grid"
        gridTemplateColumns="1fr minmax(0, 3fr) 1fr"
        placeItems="center"
      >
        <Box
          role={surah === undefined ? undefined : 'img'}
          aria-label={surah === undefined ? undefined : `Surah ${surah}`}
          display="grid"
        >
          {surah !== undefined && (
            <AyahMarker number={surah} size={25} inHeading />
          )}
        </Box>
        <chakra.h2
          dir="rtl"
          lang="ar"
          fontFamily="ArabicFont"
          fontSize="clamp(17px, 10cqw, 31px)"
          fontWeight="normal"
          lineHeight="1"
          textAlign="center"
        >
          {name}
        </chakra.h2>
        <Box
          role={juz === undefined ? undefined : 'img'}
          aria-label={juz === undefined ? undefined : `Juz ${juz}`}
          display="grid"
        >
          {juz !== undefined && <AyahMarker number={juz} size={25} inHeading />}
        </Box>
      </Box>
    </Box>
  );
}
