import {
  Box,
  Button,
  Flex,
  Heading,
  Link,
  NativeSelect,
  Stack,
  Text,
} from '@chakra-ui/react';
import {
  hadithCollections,
  hadithGrades,
  type HadithCollection,
  type HadithEntry,
  type HadithGrade,
  type HadithLanguage,
  type HadithTopic,
} from '@muminbook/core';
import API from '@muminbook/web/transport';
import { Loader } from '@muminbook/web/ui/Loader';
import { ReadingToolSidebar } from '@muminbook/web/reading/components/ReadingToolSidebar';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SuhufPosition, SuhufReadingFileSettings } from '../../types';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { ReadingSidebar } from '../sidebar/ReadingSidebarPanel';
import { BookAnnotationsList } from '../sidebar/BookAnnotationsList';
import { BookmarksIcon } from '../icons/BookmarksIcon';
import highlightCursor from '../icons/highlight-cursor.svg?url';
import commentCursor from '../icons/comment-cursor.svg?url';

function HadithFilter({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  const appearance = useWindowInputAppearance();
  return (
    <NativeSelect.Root size="sm">
      <NativeSelect.Field
        aria-label={label}
        value={value}
        css={appearance?.css}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </NativeSelect.Field>
      <NativeSelect.Indicator />
    </NativeSelect.Root>
  );
}

export function HadithReader({
  source,
  position,
  onPositionChange,
  onPassageSelect,
  onBookmark,
  bookmarked,
  bookmarkPending,
  readOnly,
  drawerWidth,
  textScale,
  activeTool,
  onToolSelect,
  onTextScaleChange,
}: {
  source: HadithCollection;
  position?: SuhufPosition;
  onPositionChange: (position: SuhufPosition) => void;
  onPassageSelect?: (
    id: number,
    language: HadithLanguage,
    rect?: DOMRect
  ) => void;
  onBookmark?: (id: number, language: HadithLanguage) => void;
  bookmarked?: (id: number) => boolean;
  bookmarkPending?: boolean;
  readOnly?: boolean;
  drawerWidth?: number;
  textScale?: Partial<Record<HadithLanguage, number>>;
  activeTool?: 'text-select' | 'highlight' | 'comment';
  onToolSelect?: (tool: 'text-select' | 'highlight' | 'comment') => void;
  onTextScaleChange?: (change: number) => void;
}) {
  const { border, text } = useSemanticColors();
  const [tab, setTab] = useState<SuhufReadingFileSettings['sidebar']>();
  const [search, setSearch] = useState('');
  const [grade, setGrade] = useState<HadithGrade | ''>('sahih');
  const [topic, setTopic] = useState('');
  const [scope, setScope] = useState<'book' | 'all'>('book');
  const [selection, setSelection] = useState<
    { id: number; source: HadithCollection | 'all' } | undefined
  >(position?.uuid ? { id: position.uuid, source } : undefined);
  const [language, setLanguage] = useState<HadithLanguage>(
    position?.id.startsWith('hadith-ar-') ? 'ar' : 'en'
  );
  const viewport = useRef<HTMLDivElement>(null);
  const restoreOffset = useRef(position?.offset ?? 0);
  const queryScope = scope === 'book' ? source : 'all';
  const topics = useQuery({
    queryKey: ['hadith-topics'],
    queryFn: ({ signal }) =>
      API.get<HadithTopic[]>('/books/hadith/topics', { signal }),
    enabled: tab === 'list',
  });
  const passages = useInfiniteQuery({
    queryKey: ['hadith-list', queryScope, search, grade, topic],
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (page) => page.next ?? undefined,
    queryFn: ({ signal, pageParam }) => {
      const query = new URLSearchParams();
      if (search) query.set('search', search);
      if (grade) query.set('grade', grade);
      if (topic) query.set('topic', topic);
      if (pageParam) query.set('after', String(pageParam));
      return API.get<{ items: HadithEntry[]; next: number | null }>(
        `/books/hadith/${queryScope}?${query}`,
        { signal }
      );
    },
  });
  const items = passages.data?.pages.flatMap((page) => page.items) ?? [];
  const detail = useQuery({
    queryKey: ['hadith-entry', selection?.source, selection?.id],
    queryFn: ({ signal }) =>
      API.get<HadithEntry>(
        `/books/hadith/${selection!.source}/${selection!.id}`,
        { signal }
      ),
    enabled: Boolean(selection),
  });
  const entry = selection ? detail.data : items[0];
  const displayedLanguage = language === 'en' && entry?.en ? 'en' : 'ar';
  const current = entry?.[displayedLanguage];
  const entryId = entry?.id;
  const activeSource = entry?.collections.some(
    (collection) => collection.source === source
  )
    ? source
    : undefined;
  const index = items.findIndex((item) => item.id === entry?.id);
  const loading = selection ? detail.isPending : passages.isPending;
  const failed = selection ? detail.isError : passages.isError;

  useLayoutEffect(() => {
    if (entryId === undefined || !viewport.current) return;
    viewport.current.scrollTop = restoreOffset.current;
    restoreOffset.current = 0;
  }, [entryId]);

  useEffect(() => {
    if (entryId !== undefined && activeSource) {
      onPositionChange({
        id: `hadith-${language}-${entryId}`,
        uuid: entryId,
        offset: viewport.current?.scrollTop ?? 0,
      });
    }
  }, [entryId, language, activeSource, onPositionChange]);

  function choose(item: HadithEntry) {
    setSelection({
      id: item.id,
      source: item.collections.some(
        (collection) => collection.source === source
      )
        ? source
        : queryScope,
    });
    setTab(undefined);
  }

  function displayTitle(item: HadithEntry) {
    return language === 'en' && item.en ? item.en.title : item.ar.title;
  }

  return (
    <Flex flex="1" minH={0} minW={0} position="relative">
      <ReadingSidebar
        activeTab={tab}
        width={drawerWidth}
        sections={onBookmark ? undefined : ['list']}
        listLabel="Hadiths"
        panelLabel="Hadith sidebar"
        onSelect={(next) => setTab(tab === next ? undefined : next)}
      >
        {tab === 'list' ? (
          <Stack px="2" gap="2" flex="1" minH={0}>
            <XSearch
              placeholder="Search hadiths"
              onSearch={(value) => setSearch(value.trim().slice(0, 120))}
            />
            <HadithFilter
              label="Collection scope"
              value={scope}
              onChange={(value) => setScope(value === 'all' ? 'all' : 'book')}
            >
              <option value="book">This collection</option>
              <option value="all">All HadeethEnc</option>
            </HadithFilter>
            <HadithFilter
              label="Grade"
              value={grade}
              onChange={(value) => setGrade(value as HadithGrade | '')}
            >
              <option value="">All grades</option>
              {Object.entries(hadithGrades).map(([id, name]) => (
                <option value={id} key={id}>
                  {name.en} · {name.ar}
                </option>
              ))}
            </HadithFilter>
            <HadithFilter label="Topic" value={topic} onChange={setTopic}>
              <option value="">All topics</option>
              {topics.data?.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.en ? `${item.en} · ${item.ar}` : item.ar}
                </option>
              ))}
            </HadithFilter>
            {topics.isError && (
              <Button size="xs" onClick={() => void topics.refetch()}>
                Retry topics
              </Button>
            )}
            {passages.isPending && <Loader flex="1" />}
            {passages.isError && !items.length && (
              <SomethingWentWrong
                transparent
                flex="1"
                onRetry={() => void passages.refetch()}
              />
            )}
            {passages.isSuccess && !items.length && (
              <Text fontSize="sm" role="status">
                No matching hadiths.
              </Text>
            )}
            {items.map((item) => (
              <Button
                key={item.id}
                variant="ghost"
                size="sm"
                flexShrink={0}
                h="auto"
                py="2"
                whiteSpace="normal"
                textAlign="start"
                justifyContent="start"
                aria-current={entry?.id === item.id ? 'true' : undefined}
                onClick={() => choose(item)}
              >
                <Text
                  lineClamp={2}
                  dir={language === 'ar' || !item.en ? 'rtl' : 'ltr'}
                >
                  {displayTitle(item)}
                </Text>
              </Button>
            ))}
            {passages.hasNextPage && (
              <Button
                size="sm"
                flexShrink={0}
                loading={passages.isFetchingNextPage}
                onClick={() => void passages.fetchNextPage()}
              >
                {passages.isFetchNextPageError
                  ? 'Retry next page'
                  : 'Load more'}
              </Button>
            )}
          </Stack>
        ) : (
          tab && <BookAnnotationsList mode={tab} source={source} />
        )}
      </ReadingSidebar>
      <Flex flex="1" minH={0} minW={0} direction="column">
        <Flex
          align="center"
          justify="space-between"
          gap="2"
          wrap="wrap"
          px="3"
          py="2"
          borderBottomWidth="1px"
          borderColor={border.default}
        >
          <Heading as="h2" size="sm">
            {scope === 'all' && !activeSource && entry
              ? 'HadeethEnc'
              : hadithCollections[source].title}
          </Heading>
          <Flex gap="1" wrap="wrap">
            <Button
              size="xs"
              variant="ghost"
              aria-pressed={language === 'en'}
              onClick={() => setLanguage('en')}
            >
              English
            </Button>
            <Button
              size="xs"
              variant="ghost"
              lang="ar"
              aria-pressed={language === 'ar'}
              onClick={() => setLanguage('ar')}
            >
              العربية
            </Button>
          </Flex>
        </Flex>
        {loading ? (
          <Loader flex="1" />
        ) : failed ? (
          <SomethingWentWrong
            transparent={readOnly}
            flex="1"
            onRetry={() =>
              void (selection ? detail.refetch() : passages.refetch())
            }
          />
        ) : entry && current ? (
          <Box
            ref={viewport}
            role="region"
            aria-label="Book text"
            className={suhufScrollbarClassName}
            flex="1"
            minH={0}
            minW={0}
            overflowY="auto"
            onScroll={() =>
              activeSource &&
              onPositionChange({
                id: `hadith-${language}-${entry.id}`,
                uuid: entry.id,
                offset: viewport.current?.scrollTop ?? 0,
              })
            }
          >
            <Stack
              as="article"
              gap="4"
              maxW="48rem"
              mx="auto"
              px={{ base: '3', md: '8' }}
              py="5"
              overflowWrap="anywhere"
            >
              {language === 'en' && !entry.en && (
                <Text role="status" fontSize="sm" color={text.secondary}>
                  {entry.englishStatus === 'pending'
                    ? 'English is pending for this Arabic revision.'
                    : 'An English translation is unavailable.'}
                </Text>
              )}
              <Heading
                as="h3"
                size="md"
                dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
              >
                {current.title}
              </Heading>
              <Text fontSize="sm" color={text.secondary}>
                {hadithGrades[entry.grade].en} ·{' '}
                <span lang="ar">
                  {entry.ar.grade || hadithGrades[entry.grade].ar}
                </span>
              </Text>
              <Box
                data-reading-line=""
                data-reading-passage-uuid={entry.id}
                data-reading-text-offset="0"
                data-reading-edition={entry.editions[displayedLanguage]}
                cursor={
                  activeTool && activeTool !== 'text-select'
                    ? `url("${activeTool === 'highlight' ? highlightCursor : commentCursor}") 3 21, crosshair`
                    : undefined
                }
                onMouseUp={() => {
                  const selected = window.getSelection();
                  if (
                    activeSource &&
                    selected?.rangeCount &&
                    !selected.isCollapsed
                  )
                    onPassageSelect?.(
                      entry.id,
                      displayedLanguage,
                      selected.getRangeAt(0).getBoundingClientRect()
                    );
                }}
              >
                <Text
                  data-reading-text=""
                  dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
                  lang={displayedLanguage}
                  whiteSpace="pre-wrap"
                  fontSize={`${(displayedLanguage === 'ar' ? 1.35 : 1) * ((textScale?.[displayedLanguage] ?? 100) / 100)}rem`}
                  lineHeight="1.9"
                >
                  {current.text}
                </Text>
              </Box>
              {current.attribution && (
                <Text
                  fontSize="sm"
                  dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
                >
                  {current.attribution}
                </Text>
              )}
              {current.explanation && (
                <Box as="details">
                  <Box as="summary">Explanation</Box>
                  <Text
                    whiteSpace="pre-wrap"
                    dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
                  >
                    {current.explanation}
                  </Text>
                </Box>
              )}
              {current.lessons.length > 0 && (
                <Box as="details">
                  <Box as="summary">Benefits</Box>
                  <Box
                    as="ul"
                    ps="6"
                    dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
                  >
                    {current.lessons.map((lesson, i) => (
                      <li key={i}>{lesson}</li>
                    ))}
                  </Box>
                </Box>
              )}
              {entry.reference && (
                <Box as="details">
                  <Box as="summary">Source references</Box>
                  <Text dir="rtl" lang="ar" whiteSpace="pre-wrap">
                    {entry.reference}
                  </Text>
                </Box>
              )}
              <Flex gap="2" align="center" wrap="wrap">
                <Link
                  fontSize="sm"
                  href={`https://hadeethenc.com/${displayedLanguage}/browse/hadith/${entry.id}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  HadeethEnc {entry.id}
                </Link>
                {activeSource &&
                  onPassageSelect &&
                  (!activeTool || activeTool === 'text-select') && (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={(event) => {
                        window.getSelection()?.removeAllRanges();
                        onPassageSelect(
                          entry.id,
                          displayedLanguage,
                          event.currentTarget.getBoundingClientRect()
                        );
                      }}
                    >
                      Passage actions
                    </Button>
                  )}
              </Flex>
              <Flex gap="2">
                {index > 0 && (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => choose(items[index - 1]!)}
                  >
                    Previous
                  </Button>
                )}
                {index >= 0 && items[index + 1] && (
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => choose(items[index + 1]!)}
                  >
                    Next
                  </Button>
                )}
                {index >= 0 && !items[index + 1] && passages.hasNextPage && (
                  <Button
                    size="xs"
                    variant="outline"
                    loading={passages.isFetchingNextPage}
                    onClick={() => void passages.fetchNextPage()}
                  >
                    Load next page
                  </Button>
                )}
              </Flex>
            </Stack>
          </Box>
        ) : (
          <Flex flex="1" align="center" justify="center">
            <Text>No matching hadiths.</Text>
          </Flex>
        )}
      </Flex>
      {(activeTool || onTextScaleChange) && (
        <ReadingToolSidebar
          activeTool={activeTool}
          readOnly={readOnly}
          onToolSelect={(tool) => {
            if (
              tool === 'text-select' ||
              tool === 'highlight' ||
              tool === 'comment'
            )
              onToolSelect?.(tool);
          }}
          textScale={textScale?.[displayedLanguage]}
          onTextScaleChange={onTextScaleChange}
          bookmarkAction={
            onBookmark && entry && activeSource
              ? {
                  saved: bookmarked?.(entry.id) ?? false,
                  disabled: bookmarkPending,
                  content: <BookmarksIcon stacked={false} />,
                  onClick: () => onBookmark(entry.id, displayedLanguage),
                }
              : undefined
          }
        />
      )}
    </Flex>
  );
}
