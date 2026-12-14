import { Box, chakra } from '@chakra-ui/react';
import { useState } from 'react';
import { useColorModeValue } from '../../../ui/theme/ColorMode';
import { Tooltip } from '../../../ui/tooltip';
import { SurahTitleFrame } from '../../icons/SurahTitleFrame';
import { AyahMarker } from './AyahMarker';

function SurahHeaderNumber({
  label,
  number,
}: {
  label: 'Surah' | 'Juz';
  number?: number;
}) {
  const [open, setOpen] = useState(false);
  if (number === undefined) return <Box />;

  return (
    <Tooltip
      content={`${label} number ${number}`}
      variant="inverted"
      positioning={{ placement: 'bottom' }}
      open={open}
      lazyMount
      closeOnClick={false}
      onOpenChange={({ open }) => setOpen(open)}
    >
      <Box
        role="img"
        aria-label={`${label} ${number}`}
        tabIndex={0}
        display="grid"
        onPointerUp={(event) => {
          if (event.pointerType === 'touch') setOpen((value) => !value);
        }}
      >
        <AyahMarker number={number} size={25} inHeading />
      </Box>
    </Tooltip>
  );
}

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
  const letters = name.match(/\p{Letter}/gu)?.length ?? 1;
  const titleSize = Math.min(7.5, 76 / letters);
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
        <SurahHeaderNumber label="Surah" number={surah} />
        <chakra.h2
          dir="rtl"
          lang="ar"
          fontFamily="ArabicFont"
          fontSize={`min(24px, ${titleSize}cqw)`}
          fontWeight="normal"
          lineHeight="1"
          textAlign="center"
          whiteSpace="nowrap"
        >
          {name}
        </chakra.h2>
        <SurahHeaderNumber label="Juz" number={juz} />
      </Box>
    </Box>
  );
}
