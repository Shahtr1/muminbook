import { Flex } from '@chakra-ui/react';
import type { QuranDivisionColors } from '@muminbook/core';
import { SurahHeader } from '@muminbook/web/reading/components/content/SurahHeader';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useState } from 'react';
import { defaultQuranDivisionColors } from '../../quranDivisionColors';
import { suhufWindowAppearance } from '../../suhufIdentity';
import { QuranReadingSettings } from './QuranReadingSettings';

export function QuranReadingPreview() {
  const [colors, setColors] = useState<QuranDivisionColors>(
    defaultQuranDivisionColors
  );
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Flex
        align="center"
        gap={2}
        h={{ base: 'ayat-base-height', md: 'ayat-md-height' }}
      >
        <SurahHeader name="سُورَةُ البَقَرَةِ" surah={2} juz={1} />
        <QuranReadingSettings
          colors={colors}
          onSave={async (patch) =>
            setColors((current) => ({ ...current, ...patch }))
          }
        />
      </Flex>
    </WindowAppearanceContext.Provider>
  );
}
