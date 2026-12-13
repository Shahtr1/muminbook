import { Box, Flex, Stack } from '@chakra-ui/react';
import {
  QuranDivisionType,
  READING_TEXT_SCALE,
  type QuranDivisionColors,
} from '@muminbook/core';
import { QuranContent } from '@muminbook/web/reading/components/content/QuranContent';
import { ReadingToolSidebar } from '@muminbook/web/reading/components/ReadingToolSidebar';
import { QuranDivisionFilter } from '@muminbook/web/reading/divisions/QuranDivisionFilter';
import type { AyahContent } from '@muminbook/web/reading/types';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useState } from 'react';
import { defaultQuranDivisionColors } from '../../quranDivisionColors';
import { suhufWindowAppearance } from '../../suhufIdentity';
import { QuranReadingSettings } from './QuranReadingSettings';

const previewText = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ';
const previewMarker = '۟';

const previewAyat: AyahContent[] = [
  {
    _id: 'preview-1',
    uuid: 1,
    surahId: 'preview-surah',
    surahStart: true,
    ayahNumber: 1,
    passage: {
      uuid: 1,
      ayahNumber: 1,
      divisions: { surah: 1, juz: 1, manzil: 1, hizb: 1, ruku: 1 },
      starts: Object.values(QuranDivisionType),
    },
    content: {
      text: `${previewText} ${previewMarker}`,
      script: 'indopak-nastaleeq',
    },
    words: [
      { position: 1, text: previewText, char_type_name: 'word' },
      { position: 2, text: previewMarker, char_type_name: 'end' },
    ],
  },
];
const previewSurahs = [{ _id: 'preview-surah', name: 'سُورَةُ الْفَاتِحَةِ', uuid: 1 }];

export function QuranReadingPreview() {
  const [colors, setColors] = useState<QuranDivisionColors>(
    defaultQuranDivisionColors
  );
  const [textScale, setTextScale] = useState<number>(
    READING_TEXT_SCALE.default
  );
  const [filterType, setFilterType] = useState(QuranDivisionType.Juz);
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Stack align="start" gap={2} w="100%">
        <Flex align="start" gap={2} w="100%">
          <Box flex="1" minW={0}>
            <QuranContent
              data={previewAyat}
              surahs={previewSurahs}
              textScale={textScale}
              filterType={filterType}
              divisionColors={colors}
            />
          </Box>
          <ReadingToolSidebar
            textScale={textScale}
            onTextScaleChange={(change) =>
              setTextScale((current) =>
                Math.max(
                  READING_TEXT_SCALE.min,
                  Math.min(READING_TEXT_SCALE.max, current + change)
                )
              )
            }
          />
          <QuranReadingSettings
            colors={colors}
            onSave={async (patch) =>
              setColors((current) => ({ ...current, ...patch }))
            }
          />
        </Flex>
        <QuranDivisionFilter
          value={filterType}
          onChange={setFilterType}
          divisionColors={colors}
        />
      </Stack>
    </WindowAppearanceContext.Provider>
  );
}
