import { Box, Flex, Heading, Stack, Text } from '@chakra-ui/react';
import { READING_TEXT_SCALE } from '@muminbook/core';
import type { ReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import type { AyahContent } from '@muminbook/web/reading/types';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { CollapsibleWorkspaceBar } from './CollapsibleWorkspaceBar';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';

export type FootnoteSelection = {
  uuid: number;
  id: number;
  readingUuid?: number;
};

export function SahihFootnotes({
  ayat,
  passageStore,
  selection,
  expanded,
  onToggle,
  position = 'bottom',
  textScale = READING_TEXT_SCALE.default,
}: {
  ayat: AyahContent[];
  passageStore: ReadingPassageStore;
  selection?: FootnoteSelection;
  expanded: boolean;
  onToggle: () => void;
  position?: 'bottom' | 'right';
  textScale?: number;
}) {
  const { surface, text } = useSemanticColors();
  const passage = useSyncExternalStore(
    passageStore.subscribe,
    passageStore.getPassage
  );
  const currentSelection =
    passage?.uuid === selection?.readingUuid ? selection : undefined;
  const ayah = ayat.find(
    ({ uuid }) => uuid === (currentSelection?.uuid ?? passage?.uuid)
  );
  const notes = ayah?.content.footnotes ?? [];
  const scrollArea = useRef<HTMLDivElement>(null);
  const selectedNote = useRef<HTMLDivElement>(null);
  const location = ayah?.passage;

  useLayoutEffect(() => {
    if (!expanded || !selectedNote.current || !scrollArea.current) return;
    const item = selectedNote.current;
    const area = scrollArea.current;
    area.scrollTop +=
      item.getBoundingClientRect().top - area.getBoundingClientRect().top;
    item.focus({ preventScroll: true });
  }, [expanded, currentSelection]);

  return (
    <CollapsibleWorkspaceBar
      position={position}
      label="Translator footnotes controls"
      controlsLabel="footnotes"
      expanded={expanded}
      onToggle={onToggle}
    >
      <Box
        as="section"
        aria-label="Translator footnotes"
        display="flex"
        flexDirection="column"
        flex="1"
        minH={0}
        minW={0}
        bg={position === 'right' ? surface.content : surface.base}
        px="3"
        pt="2"
        pb="2"
        fontSize={`${(0.875 * textScale) / 100}rem`}
      >
        <Flex align="baseline" gap="2">
          <Heading as="h2" fontSize="inherit">
            Footnotes
          </Heading>
          {location && (
            <Text fontSize="0.86em" color={text.secondary}>
              {location.divisions.surah}:{location.ayahNumber}
            </Text>
          )}
        </Flex>
        <Stack
          ref={scrollArea}
          role="region"
          aria-label="Footnote text"
          tabIndex={0}
          className={suhufScrollbarClassName}
          maxH={position === 'bottom' ? 'min(24dvh, 11rem)' : undefined}
          flex={position === 'right' ? '1' : undefined}
          minH={0}
          overflowY="auto"
          overscrollBehavior="contain"
          gap="2"
          pt="1"
        >
          {notes.length ? (
            notes.map(({ id, marker, text: note }) => {
              const selected = id === currentSelection?.id;
              return (
                <Flex
                  key={id}
                  ref={selected ? selectedNote : undefined}
                  tabIndex={selected ? -1 : undefined}
                  aria-current={selected || undefined}
                  aria-label={`Footnote ${marker}`}
                  role="group"
                  align="start"
                  flexShrink={0}
                  gap="2"
                >
                  <Text
                    as="span"
                    flexShrink={0}
                    minW="5"
                    px="1"
                    textAlign="center"
                    borderRadius="sm"
                    fontVariantNumeric="tabular-nums"
                    fontWeight="semibold"
                    bg={
                      selected
                        ? { base: '#404040', _dark: '#d4d4d4' }
                        : undefined
                    }
                    color={
                      selected
                        ? { base: 'white', _dark: '#171717' }
                        : text.secondary
                    }
                  >
                    {marker}
                  </Text>
                  <Stack gap="1" minW={0} overflowWrap="anywhere">
                    {note
                      .split(/<\/?p>/i)
                      .filter((paragraph) => paragraph.trim())
                      .map((paragraph, index) => (
                        <Text key={index}>{paragraph}</Text>
                      ))}
                  </Stack>
                </Flex>
              );
            })
          ) : (
            <Text color={text.secondary}>No footnotes for this ayah.</Text>
          )}
        </Stack>
      </Box>
    </CollapsibleWorkspaceBar>
  );
}
