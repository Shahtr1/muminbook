import { Box, Button, Flex, Link, Stack, Text } from '@chakra-ui/react';
import {
  hadithEnglishStatus,
  type HadithEntry,
  type HadithLanguage,
} from '@muminbook/core';
import { useReadingSelection } from '@muminbook/web/reading/hooks/useReadingSelection';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useRef } from 'react';
import { annotationCursor as getAnnotationCursor } from '../../icons/annotationCursor';
import { suhufScrollbarClassName } from '../../scrollbar/SuhufScrollbar';
import { tafsirReadingAppearance } from '../tafsirReadingAppearance';
import { HadithLanguageButton } from './HadithLanguageButton';
import { HadithPageHeader } from './HadithPageHeader';
import { HadithPageNotes } from './HadithPageNotes';
import type {
  HadithAnnotationAnchor,
  HadithReaderProps,
} from './hadithReaderTypes';
import type { useHadithReaderPreferences } from './hooks/useHadithReaderPreferences';
import type { useHadithReadingPosition } from './hooks/useHadithReadingPosition';

export function HadithReadingPage({
  entry,
  current,
  collectionNumber,
  displayedLanguage,
  preferences,
  position,
  pageScale,
  activeTool,
  onSelectSourceEntry,
  onPassageSelect,
}: {
  entry: HadithEntry;
  current: HadithEntry['ar'];
  collectionNumber?: string;
  displayedLanguage: HadithLanguage;
  preferences: ReturnType<typeof useHadithReaderPreferences>;
  position: ReturnType<typeof useHadithReadingPosition>;
  pageScale: number;
  activeTool: HadithReaderProps['activeTool'];
  onSelectSourceEntry: (id: number) => void;
  onPassageSelect?: HadithReaderProps['onPassageSelect'];
}) {
  const { border, icon, text } = useSemanticColors();
  const { language, sections, jumpSection, changeSection, switchLanguage } =
    preferences;
  const { viewport, saveScrollPosition } = position;
  const article = useRef<HTMLDivElement>(null);
  const entryId = entry.id;
  const switchLanguageLabel =
    language === 'en' ? 'Read in Arabic' : 'Read in English';
  const bodyFontSize = `${pageScale * (displayedLanguage === 'ar' ? 1.875 : 1.25)}rem`;
  const headingFontSize = `${pageScale * (displayedLanguage === 'ar' ? 2.25 : 1.5)}rem`;
  useReadingSelection(article, Boolean(onPassageSelect), (range) => {
    if (
      range.startContainer.parentElement?.closest('[data-reading-text]') &&
      range.endContainer.parentElement?.closest('[data-reading-text]')
    )
      onPassageSelect?.(
        entryId,
        displayedLanguage,
        range.getBoundingClientRect()
      );
  });
  const annotationAnchor: HadithAnnotationAnchor = {
    'data-reading-line': '',
    'data-reading-passage-uuid': entryId,
    'data-reading-text-offset': 0,
    'data-reading-edition': entry.editions[displayedLanguage],
  };
  const annotationCursor =
    activeTool && activeTool !== 'text-select'
      ? getAnnotationCursor(activeTool)
      : undefined;

  return (
    <Box
      ref={viewport}
      role="region"
      aria-label="Book text"
      className={suhufScrollbarClassName}
      flex="1"
      minH={0}
      minW={0}
      overflowY="auto"
      css={{ overflowAnchor: 'none' }}
      onScroll={saveScrollPosition}
    >
      <Flex
        position="sticky"
        top="2"
        zIndex={1}
        h="0"
        pe="3"
        justify="end"
        pointerEvents="none"
      >
        <HadithLanguageButton
          switchLanguageLabel={switchLanguageLabel}
          onSwitchLanguage={switchLanguage}
        />
      </Flex>
      <Stack
        as="article"
        ref={article}
        gap={{ base: '5', md: '7' }}
        css={tafsirReadingAppearance.page}
        fontFamily={tafsirReadingAppearance.fontFamily}
        fontSize={bodyFontSize}
        lineHeight="1.75"
        pt={{ base: '6', md: '12' }}
        pb={{ base: '8', md: '12' }}
        px={{ base: '1', md: '2' }}
        overflowWrap="anywhere"
      >
        <HadithPageHeader
          entry={entry}
          current={current}
          displayedLanguage={displayedLanguage}
          collectionNumber={collectionNumber}
          headingFontSize={headingFontSize}
        />
        {language === 'en' && !entry.en && (
          <Text role="status" color={icon.default}>
            {entry.englishStatus === 'pending'
              ? hadithEnglishStatus.pending
              : hadithEnglishStatus.unavailable}
          </Text>
        )}
        {entry.sourceEntries && (
          <Stack gap="1" aria-label="Hadith source entries">
            <Text color={icon.default}>
              {entry.sourceEntries.length} source entries
            </Text>
            <Flex gap="1" wrap="wrap">
              {entry.sourceEntries.map(({ id, label }, index) => (
                <Button
                  key={id}
                  size="xs"
                  fontSize="inherit"
                  whiteSpace="normal"
                  h="auto"
                  minH="6"
                  variant={entry.id === id ? 'subtle' : 'ghost'}
                  aria-pressed={entry.id === id}
                  onClick={() => onSelectSourceEntry(id)}
                >
                  {label ?? `Source entry ${index + 1}`}
                </Button>
              ))}
            </Flex>
          </Stack>
        )}
        <Box
          as="blockquote"
          position="relative"
          {...annotationAnchor}
          data-reading-hadith-section=""
          cursor={annotationCursor}
        >
          <Text
            data-reading-text=""
            dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
            lang={displayedLanguage}
            whiteSpace="pre-wrap"
            lineHeight={displayedLanguage === 'ar' ? '1.85' : '1.75'}
          >
            {current.text}
          </Text>
        </Box>
        {current.attribution && (
          <Text
            color={text.secondary}
            textAlign="end"
            lang={displayedLanguage}
            dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
          >
            {current.attribution}
          </Text>
        )}
        <HadithPageNotes
          entry={entry}
          current={current}
          displayedLanguage={displayedLanguage}
          headingFontSize={headingFontSize}
          annotationAnchor={annotationAnchor}
          annotationCursor={annotationCursor}
          sections={sections}
          changeSection={changeSection}
          jumpSection={jumpSection}
        />
        <Flex
          as="footer"
          gap="2"
          align="center"
          justify="space-between"
          wrap="wrap"
          borderTopWidth="1px"
          borderColor={border.default}
          pt="3"
        >
          <Link
            href={`https://hadeethenc.com/${displayedLanguage}/browse/hadith/${entry.id}`}
            target="_blank"
            rel="noreferrer"
          >
            HadeethEnc {entry.id}
          </Link>
        </Flex>
      </Stack>
    </Box>
  );
}
