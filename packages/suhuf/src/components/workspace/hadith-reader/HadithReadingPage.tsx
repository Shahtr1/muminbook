import { Box, Button, Flex, Link, Stack, Text } from '@chakra-ui/react';
import type { HadithEntry, HadithLanguage } from '@muminbook/core';
import { useReadingSelection } from '@muminbook/web/reading/hooks/useReadingSelection';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useRef } from 'react';
import { annotationCursor as getAnnotationCursor } from '../../icons/annotationCursor';
import { suhufScrollbarClassName } from '../../scrollbar/SuhufScrollbar';
import { tafsirReadingAppearance } from '../tafsirReadingAppearance';
import { HadithLanguageButton } from './HadithLanguageButton';
import { HadithPageHeader } from './HadithPageHeader';
import { HadithPageNotes } from './HadithPageNotes';
import { hadithEnglishText } from './hadithPageText';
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
  const { sections, changeSection, switchLanguage } = preferences;
  const { viewport, saveScrollPosition } = position;
  const article = useRef<HTMLDivElement>(null);
  const entryId = entry.id;
  const arabic = displayedLanguage === 'ar';
  const bodyFontSize = `${pageScale * (arabic ? 1.5 : 1.25)}rem`;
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
      {entry.en && (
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
            switchLanguageLabel={
              arabic ? 'القراءة بالإنجليزية' : 'Read in Arabic'
            }
            onSwitchLanguage={switchLanguage}
          />
        </Flex>
      )}
      <Stack
        as="article"
        ref={article}
        lang={displayedLanguage}
        dir={arabic ? 'rtl' : 'ltr'}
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
        />
        {entry.sourceEntries && (
          <Stack
            gap="1"
            aria-label={arabic ? 'روايات الحديث' : 'Hadith source entries'}
          >
            <Text color={icon.default}>
              {arabic
                ? `عدد الروايات: ${entry.sourceEntries.length}`
                : `${entry.sourceEntries.length} source entries`}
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
                  {arabic
                    ? `الرواية ${index + 1}`
                    : (hadithEnglishText(label) ?? `Source entry ${index + 1}`)}
                </Button>
              ))}
            </Flex>
          </Stack>
        )}
        {current.text ? (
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
        ) : (
          <Text role="status" color={text.secondary}>
            Hadith text unavailable in English.
          </Text>
        )}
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
          annotationAnchor={annotationAnchor}
          annotationCursor={annotationCursor}
          sections={sections}
          changeSection={changeSection}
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
            {arabic ? 'موسوعة الأحاديث النبوية' : 'HadeethEnc'} {entry.id}
          </Link>
        </Flex>
      </Stack>
    </Box>
  );
}
