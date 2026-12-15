import { Box, Flex, Stack } from '@chakra-ui/react';
import {
  QuranDivisionType,
  READING_TEXT_SCALE,
  defaultQuranRecordingSetId,
  type QuranRecordingSetId,
  type QuranDivisionColors,
} from '@muminbook/core';
import { QuranContent } from '@muminbook/web/reading/components/content/QuranContent';
import { ReadingToolSidebar } from '@muminbook/web/reading/components/ReadingToolSidebar';
import { QuranDivisionFilter } from '@muminbook/web/reading/divisions/QuranDivisionFilter';
import type { AyahContent } from '@muminbook/web/reading/types';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useRef, useState } from 'react';
import { defaultQuranDivisionColors } from '../../quranDivisionColors';
import { suhufActiveAccent, suhufWindowAppearance } from '../../suhufIdentity';
import { AyahPlaybackButton } from './AyahPlaybackButton';
import { suhufAyahBackgrounds } from '../../suhufColors';
import { QuranReadingSettings } from './QuranReadingSettings';
import { RecitationAyahDetails } from '../sidebar/RecitationAyahDetails';
import { FollowRecitationButton } from '../sidebar/FollowRecitationButton';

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
      ...previewText.split(' ').map((text, index) => ({
        position: index + 1,
        text,
        char_type_name: 'word' as const,
      })),
      { position: 5, text: previewMarker, char_type_name: 'end' },
    ],
  },
];
const previewSurahs = [{ _id: 'preview-surah', name: 'سُورَةُ الْفَاتِحَةِ', uuid: 1 }];

export function QuranReadingPreview() {
  const reading = useRef<HTMLDivElement>(null);
  const [colors, setColors] = useState<QuranDivisionColors>(
    defaultQuranDivisionColors
  );
  const [textScale, setTextScale] = useState<number>(
    READING_TEXT_SCALE.default
  );
  const [filterType, setFilterType] = useState(QuranDivisionType.Juz);
  const [word, setWord] = useState(0);
  const [follow, setFollow] = useState(false);
  const [recordingSetId, setRecordingSetId] = useState<QuranRecordingSetId>(
    defaultQuranRecordingSetId
  );
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Stack align="start" gap={2} w="100%">
        <Flex align="start" gap={2} w="100%">
          <Box ref={reading} flex="1" minW={0}>
            <QuranContent
              data={previewAyat}
              surahs={previewSurahs}
              textScale={textScale}
              filterType={filterType}
              divisionColors={colors}
              interaction={{
                backgrounds: suhufAyahBackgrounds,
                highlightColor: suhufActiveAccent,
                active: word
                  ? { surahId: 'preview-surah', ayah: 1, word, wordCount: 4 }
                  : undefined,
                wrapMarker: (ayah, marker) => (
                  <AyahPlaybackButton
                    ayah={ayah.ayahNumber}
                    onSelect={() => setWord((current) => (current % 4) + 1)}
                  >
                    {marker}
                  </AyahPlaybackButton>
                ),
              }}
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
            recordingSetId={recordingSetId}
            onSave={async ({ recordingSetId, ...patch }) => {
              setColors((current) => ({ ...current, ...patch }));
              if (recordingSetId) setRecordingSetId(recordingSetId);
            }}
          />
        </Flex>
        <Stack w="40px" align="center">
          <RecitationAyahDetails
            surah={1}
            ayah={1}
            text={previewText}
            onJump={() => reading.current?.scrollIntoView({ block: 'nearest' })}
          />
          <FollowRecitationButton
            enabled={follow}
            onToggle={() => setFollow((current) => !current)}
          />
        </Stack>
        <QuranDivisionFilter
          value={filterType}
          onChange={setFilterType}
          divisionColors={colors}
        />
      </Stack>
    </WindowAppearanceContext.Provider>
  );
}
