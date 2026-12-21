import { Box, Flex } from '@chakra-ui/react';
import { QuranDivisionType, READING_TEXT_SCALE } from '@muminbook/core';
import { ConnectionReadingToolsToggle } from './ConnectionReadingToolsToggle';
import { ReadingToolSidebar } from '@muminbook/web/reading/components/ReadingToolSidebar';
import { EnglishContent } from '@muminbook/web/reading/components/content/EnglishContent';
import { createReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import type { AyahContent } from '@muminbook/web/reading/types';
import { useState } from 'react';
import { sahihReadingAppearance } from './sahihReadingAppearance';
import { SahihFootnotes, type FootnoteSelection } from './SahihFootnotes';
import { suhufAyahBackgrounds, suhufBookTargetStyles } from '../../suhufColors';

const surahs = [
  {
    _id: 'opening',
    name: 'Al-Fatihah',
    transliteration: 'Al-Fatihah',
    meaning: 'The Opening',
  },
  {
    _id: 'cow',
    name: 'Al-Baqarah',
    transliteration: 'Al-Baqarah',
    meaning: 'The Cow',
  },
];
const ayat: AyahContent[] = [
  {
    _id: '1',
    uuid: 1,
    surahId: 'opening',
    surahStart: true,
    ayahNumber: 1,
    passage: {
      uuid: 1,
      ayahNumber: 1,
      starts: [QuranDivisionType.Surah],
      divisions: { surah: 1, juz: 1, manzil: 1, hizb: 1, ruku: 1 },
    },
    content: {
      text: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.',
      footnotes: [
        { id: 1, marker: '1', offset: 20, text: 'Sample translator’s note.' },
      ],
    },
  },
  {
    _id: '2',
    uuid: 2,
    surahId: 'opening',
    surahStart: false,
    ayahNumber: 2,
    content: { text: '[All] praise is [due] to Allah, Lord of the worlds.' },
  },
  {
    _id: '8',
    uuid: 8,
    surahId: 'cow',
    surahStart: true,
    ayahNumber: 1,
    content: { text: 'Alif, Lam, Meem.' },
  },
  {
    _id: '9',
    uuid: 9,
    surahId: 'cow',
    surahStart: false,
    ayahNumber: 2,
    content: {
      text: 'This is the Book about which there is no doubt, a guidance for those conscious of Allah.',
    },
  },
];

export function SahihReadingPreview({
  footnotesPosition = 'bottom',
}: {
  footnotesPosition?: 'bottom' | 'right';
}) {
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const [passageStore] = useState(createReadingPassageStore);
  const [expanded, setExpanded] = useState(true);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [selection, setSelection] = useState<FootnoteSelection>();
  const [textScale, setTextScale] = useState<number>(
    READING_TEXT_SCALE.default
  );
  return (
    <Box
      position="relative"
      css={footnotesPosition === 'right' ? suhufBookTargetStyles : undefined}
    >
      <Box
        display={footnotesPosition === 'right' ? 'flex' : 'block'}
        h={footnotesPosition === 'right' ? '260px' : undefined}
        minW={0}
      >
        <Box
          position="relative"
          flex="1"
          minW={0}
          minH={0}
          display="flex"
          flexDirection="column"
        >
          <Box
            ref={setViewport}
            flex={footnotesPosition === 'right' ? '1' : undefined}
            minW={0}
            minH={0}
            css={sahihReadingAppearance.viewport}
            maxH="24rem"
            overflow="auto"
          >
            {viewport && (
              <EnglishContent
                data={ayat}
                selectedPassageUuid={
                  footnotesPosition === 'right' ? 1 : undefined
                }
                textScale={textScale}
                surahs={surahs}
                appearance={sahihReadingAppearance}
                selectionBackgrounds={suhufAyahBackgrounds}
                viewport={viewport}
                onPassageChange={passageStore.setPassage}
                onFootnoteSelect={(uuid, id) => {
                  setExpanded(true);
                  setSelection({
                    uuid,
                    id,
                    readingUuid: passageStore.getPassage()?.uuid,
                  });
                }}
              />
            )}
          </Box>
        </Box>
        {footnotesPosition === 'right' && (
          <Box display={{ base: 'none', md: 'block' }} alignSelf="flex-end">
            <ReadingToolSidebar
              readOnly
              compactButtons
              passageStore={passageStore}
              textScale={textScale}
              onTextScaleChange={(change) =>
                setTextScale((current) => current + change)
              }
            />
          </Box>
        )}
        <SahihFootnotes
          position={footnotesPosition}
          ayat={ayat}
          passageStore={passageStore}
          expanded={expanded}
          selection={selection}
          onToggle={() => {
            setSelection(undefined);
            setExpanded((open) => !open);
          }}
        />
      </Box>
      {footnotesPosition === 'right' && (
        <Flex display={{ base: 'flex', md: 'none' }} justify="flex-end">
          <ConnectionReadingToolsToggle
            open={toolsOpen}
            onOpenChange={setToolsOpen}
            passageStore={passageStore}
            textScale={textScale}
            onTextScaleChange={(change) =>
              setTextScale((current) => current + change)
            }
          />
        </Flex>
      )}
    </Box>
  );
}

export function ConnectionReadingToolsMenuPreview() {
  const [open, setOpen] = useState(false);
  const [passageStore] = useState(() => {
    const store = createReadingPassageStore();
    store.setPassage(ayat[0].passage);
    return store;
  });
  return (
    <Box display={{ base: 'block', md: 'none' }}>
      <ConnectionReadingToolsToggle
        open={open}
        onOpenChange={setOpen}
        passageStore={passageStore}
      />
    </Box>
  );
}
