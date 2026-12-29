import {
  Accordion,
  Box,
  Button,
  Flex,
  Link,
  Stack,
  Text,
} from '@chakra-ui/react';
import { createNameSearch } from '@muminbook/core';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useLayoutEffect, useRef, useState } from 'react';
import type { FamilyTreeReferenceEntry } from './referenceEntries';
import { useFamilyTreeReferenceColors } from './FamilyTreeReferenceDialog';
import { FamilyTreeArabicName } from './FamilyTreeArabicName';
import { FamilyTreeSearchField } from './FamilyTreeSearchField';
import {
  LuArrowUpRight,
  LuBookOpen,
  LuChevronDown,
  LuCrosshair,
} from './icons/ReferenceIcons';

export type ReadingTarget = {
  surah: number;
  ayah: number;
};

function EntrySources({
  sources,
  opening,
  onRead,
}: {
  sources: FamilyTreeReferenceEntry['sources'];
  opening: string | undefined;
  onRead: (target: ReadingTarget, key: string) => void;
}) {
  const { accent, accentBorder, accentSurface, text } =
    useFamilyTreeReferenceColors();
  return (
    <Stack gap="2" as="section" aria-label="Sources">
      <Text fontWeight="semibold" fontSize="sm">
        Sources
      </Text>
      <Stack
        gap={0}
        borderWidth="1px"
        borderColor={accentBorder}
        borderRadius="lg"
        overflow="hidden"
      >
        {sources.map((source) => {
          const isQuran = source.kind === 'Quran';
          const reference = isQuran
            ? `${source.surah}:${source.ayah}${source.lastAyah === undefined ? '' : `–${source.lastAyah}`}`
            : source.title;
          const url = isQuran
            ? `https://quran.com/${source.surah}/${source.ayah}${source.lastAyah === undefined ? '' : `-${source.lastAyah}`}`
            : source.url;
          const provider =
            source.kind === 'Hadith' ? 'Sunnah.com' : 'Quran.com';
          return (
            <Flex
              key={url}
              align="center"
              gap={2}
              wrap="wrap"
              justify="space-between"
              px={3}
              py={2}
              borderBottomWidth="1px"
              borderColor={accentBorder}
              _last={{ borderBottomWidth: 0 }}
            >
              <Box minW={0}>
                <Text fontSize="xs" color={text.secondary}>
                  {source.kind} · {provider}
                </Text>
                <Link
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  color={accent}
                  fontSize="sm"
                  display="inline-flex"
                  alignItems="center"
                  gap={1}
                >
                  {reference} <LuArrowUpRight aria-hidden="true" />
                </Link>
              </Box>
              {isQuran && (
                <Button
                  size="sm"
                  variant="ghost"
                  color={accent}
                  _hover={{ bg: accentSurface }}
                  loading={opening === url}
                  disabled={Boolean(opening) && opening !== url}
                  aria-label={`Read ${reference} in Suhuf`}
                  onClick={() => onRead(source, url)}
                >
                  <LuBookOpen aria-hidden="true" /> Read in Suhuf
                </Button>
              )}
            </Flex>
          );
        })}
      </Stack>
    </Stack>
  );
}

export function FamilyTreePeople({
  entries,
  kind,
  selected,
  opening,
  treeIds,
  onShowOnTree,
  onRead,
}: {
  entries: readonly FamilyTreeReferenceEntry[];
  kind: 'prophets' | 'names';
  selected?: string;
  opening: string | undefined;
  treeIds: ReadonlyMap<string, string>;
  onShowOnTree: (id: string) => void;
  onRead: (target: ReadingTarget, key: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState<string | undefined>(
    selected ?? entries[0]?.id
  );
  const scrollArea = useRef<HTMLDivElement>(null);
  const headingAnchor = useRef<{ id: string; top?: number } | undefined>(
    selected ? { id: selected } : undefined
  );
  const { accent, accentSurface, accentBorder, border, surface, text } =
    useFamilyTreeReferenceColors();
  const searchLabel =
    kind === 'prophets' ? 'Search prophets' : 'Search other names';
  const search = createNameSearch(query);
  const results = entries.filter((entry) =>
    search.matches(entry.name, entry.arabic, entry.alias)
  );
  const list = useVirtualizer({
    count: results.length,
    getScrollElement: () => scrollArea.current,
    getItemKey: (index) => results[index].id,
    estimateSize: () => 64,
    paddingStart: 4,
    paddingEnd: 4,
    overscan: 5,
  });
  const rows = list.getVirtualItems();

  useLayoutEffect(() => {
    const anchor = headingAnchor.current;
    const area = scrollArea.current;
    if (!anchor || !area) return;
    const heading = area.querySelector(`[data-entry="${anchor.id}"]`);
    if (!heading) {
      const index = results.findIndex((entry) => entry.id === anchor.id);
      if (index !== -1) list.scrollToIndex(index, { align: 'start' });
      return;
    }
    headingAnchor.current = undefined;

    const frame = area.getBoundingClientRect();
    const bounds = heading.getBoundingClientRect();
    const targetTop = Math.max(
      frame.top + 4,
      Math.min(anchor.top ?? frame.top, frame.bottom - bounds.height - 4)
    );
    area.scrollTop += bounds.top - targetTop;
  });

  function selectEntry(id?: string) {
    const heading =
      id && scrollArea.current?.querySelector(`[data-entry="${id}"]`);
    headingAnchor.current =
      id && heading
        ? { id, top: heading.getBoundingClientRect().top }
        : undefined;
    setExpanded(id);
  }

  return (
    <Stack minH={0} flex={1} gap={3}>
      <FamilyTreeSearchField
        placeholder={searchLabel}
        inputAriaLabel={searchLabel}
        value={query}
        onChange={(value) => {
          headingAnchor.current = undefined;
          scrollArea.current?.scrollTo({ top: 0 });
          setQuery(value);
        }}
      />
      <Box
        ref={scrollArea}
        role="region"
        tabIndex={0}
        aria-label={
          kind === 'prophets' ? 'Browse prophets' : 'Browse other names'
        }
        minH={0}
        flex={1}
        overflowY="auto"
        overscrollBehavior="contain"
        css={{ overflowAnchor: 'none' }}
        m="-1"
        onKeyDown={(event) => {
          if (!results.length || event.target !== event.currentTarget) return;
          if (event.key !== 'Home' && event.key !== 'End') return;
          const atEnd = event.key === 'End';
          event.preventDefault();
          list.scrollToIndex(atEnd ? results.length - 1 : 0, {
            align: atEnd ? 'end' : 'start',
          });
        }}
      >
        <Accordion.Root
          collapsible
          value={expanded ? [expanded] : []}
          onValueChange={({ value }) => selectEntry(value[0])}
          variant="plain"
          size="md"
          px="1"
          pt={`${rows[0]?.start ?? 0}px`}
          pb={`${list.getTotalSize() - (rows.at(-1)?.end ?? 0)}px`}
        >
          {rows.map(({ index, key }) => {
            const entry = results[index];
            const treeId = treeIds.get(entry.id);
            return (
              <Box
                key={key}
                data-index={index}
                ref={list.measureElement}
                pb={2}
              >
                <Accordion.Item
                  value={entry.id}
                  borderWidth="1px"
                  borderColor={border.default}
                  borderRadius="xl"
                  _open={{ borderColor: accentBorder }}
                >
                  <Accordion.ItemTrigger
                    data-entry={entry.id}
                    alignItems="center"
                    gap={3}
                    px={{ base: 3, md: 4 }}
                    py={3}
                    borderRadius="inherit"
                    color={text.primary}
                    _hover={{ bg: surface.subtle }}
                    _open={{ bg: accentSurface, borderBottomRadius: '0' }}
                  >
                    <Text
                      as="span"
                      flex={1}
                      fontWeight="semibold"
                      textAlign="start"
                    >
                      {entry.name}
                    </Text>
                    <FamilyTreeArabicName color={accent}>
                      {entry.arabic}
                    </FamilyTreeArabicName>
                    <Accordion.ItemIndicator color={accent}>
                      <LuChevronDown aria-hidden="true" />
                    </Accordion.ItemIndicator>
                  </Accordion.ItemTrigger>
                  <Accordion.ItemContent
                    css={{
                      '&[data-state="open"]': { animationName: 'none' },
                      '&[data-state="closed"]': { display: 'none' },
                    }}
                  >
                    {expanded === entry.id && (
                      <Accordion.ItemBody px={{ base: 3, md: 4 }} py={4}>
                        <Stack gap={3}>
                          <Text fontSize="sm" lineHeight="tall">
                            {entry.description}
                          </Text>
                          <EntrySources
                            sources={entry.sources}
                            opening={opening}
                            onRead={onRead}
                          />
                          {treeId && (
                            <Button
                              alignSelf="start"
                              size="sm"
                              variant="outline"
                              color={accent}
                              borderColor={accentBorder}
                              _hover={{ bg: accentSurface }}
                              onClick={() => onShowOnTree(treeId)}
                            >
                              <LuCrosshair aria-hidden="true" /> Show on tree
                            </Button>
                          )}
                        </Stack>
                      </Accordion.ItemBody>
                    )}
                  </Accordion.ItemContent>
                </Accordion.Item>
              </Box>
            );
          })}
        </Accordion.Root>
        {!results.length && (
          <Text p={4} role="status" color={text.secondary} textAlign="center">
            No matching names.
          </Text>
        )}
      </Box>
    </Stack>
  );
}
