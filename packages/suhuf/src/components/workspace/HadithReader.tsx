import {
  Box,
  Button,
  Flex,
  Heading,
  Link,
  Stack,
  Text,
} from '@chakra-ui/react';
import {
  hadithCollections,
  hadithEnglishStatus,
  hadithGrades,
  type HadithCollection,
  type HadithEntry,
  type HadithGrade,
  type HadithLanguage,
  type HadithSortOrder,
} from '@muminbook/core';
import API from '@muminbook/web/transport';
import { Loader } from '@muminbook/web/ui/Loader';
import { ReadingToolSidebar } from '@muminbook/web/reading/components/ReadingToolSidebar';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Ref,
} from 'react';
import type { SuhufPosition, SuhufReadingFileSettings } from '../../types';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { ReadingSidebar } from '../sidebar/ReadingSidebarPanel';
import { BookAnnotationsList } from '../sidebar/BookAnnotationsList';
import {
  HadithSidebarList,
  type HadithGradeFilter,
} from '../sidebar/HadithSidebarList';
import { BookmarksIcon } from '../icons/BookmarksIcon';
import highlightCursor from '../icons/highlight-cursor.svg?url';
import commentCursor from '../icons/comment-cursor.svg?url';

type HadithListCursor = { id: number; grade?: HadithGrade; reference?: string };

function uniqueHadithRows(items: HadithEntry[]) {
  const seen = new Set<number>();
  return items.filter((item) => {
    const group = item.sourceEntries?.[0]?.id ?? item.id;
    if (seen.has(group)) return false;
    seen.add(group);
    return true;
  });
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
  bookRoot,
  initialListOpen,
  onListOpenChange,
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
  bookRoot?: Ref<HTMLDivElement>;
  initialListOpen?: boolean;
  onListOpenChange?: (open: boolean) => void;
  textScale?: Partial<Record<HadithLanguage, number>>;
  activeTool?: 'text-select' | 'highlight' | 'comment';
  onToolSelect?: (tool: 'text-select' | 'highlight' | 'comment') => void;
  onTextScaleChange?: (change: number) => void;
}) {
  const { border, icon, text } = useSemanticColors();
  const [tab, setTab] = useState<
    SuhufReadingFileSettings['sidebar'] | 'topics'
  >(initialListOpen ? 'list' : undefined);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [grade, setGrade] = useState<HadithGradeFilter>('all');
  const [order, setOrder] = useState<HadithSortOrder>('number');
  const [selection, setSelection] = useState<HadithEntry>();
  const [sourceEntryId, setSourceEntryId] = useState<number>();
  const [restoredId] = useState(position?.uuid);
  const [language, setLanguage] = useState<HadithLanguage>(
    position?.id.startsWith('hadith-ar-') ? 'ar' : 'en'
  );
  const viewport = useRef<HTMLDivElement>(null);
  const restoreOffset = useRef(position?.offset ?? 0);
  const passages = useInfiniteQuery({
    queryKey: ['hadith-list', source, search, grade, order],
    initialPageParam: undefined as HadithListCursor | undefined,
    getNextPageParam: (page) =>
      page.next && (page.nextGrade || page.nextReference)
        ? {
            id: page.next,
            grade: page.nextGrade ?? undefined,
            reference: page.nextReference ?? undefined,
          }
        : undefined,
    queryFn: ({ signal, pageParam }) => {
      const query = new URLSearchParams({
        order,
        includeSourceEntries: 'true',
      });
      if (search) query.set('search', search);
      if (grade !== 'all') query.set('grade', grade);
      if (pageParam) {
        query.set('after', String(pageParam.id));
        if (pageParam.grade) query.set('afterGrade', pageParam.grade);
        if (pageParam.reference) query.set('afterRef', pageParam.reference);
      }
      return API.get<{
        items: HadithEntry[];
        next: number | null;
        nextGrade?: HadithGrade | null;
        nextReference?: string | null;
      }>(`/books/hadith/${source}?${query}`, { signal });
    },
  });
  const items = useMemo(
    () =>
      uniqueHadithRows(
        passages.data?.pages.flatMap((page) => page.items) ?? []
      ),
    [passages.data]
  );
  const detailId = sourceEntryId ?? (selection ? undefined : restoredId);
  const detail = useQuery({
    queryKey: ['hadith-entry', source, detailId],
    queryFn: ({ signal }) =>
      API.get<HadithEntry>(`/books/hadith/${source}/${detailId}`, { signal }),
    enabled: detailId !== undefined,
  });
  const isRestoring = detailId !== undefined;
  const entry = isRestoring ? detail.data : (selection ?? items[0]);
  const displayedLanguage = language === 'en' && entry?.en ? 'en' : 'ar';
  const current = entry?.[displayedLanguage];
  const entryId = entry?.id;
  const activeSource = entry?.collections.some(
    (collection) => collection.source === source
  )
    ? source
    : undefined;
  const index = items.findIndex(
    (item) =>
      item.id === entryId ||
      item.sourceEntries?.some(({ id }) => id === entryId)
  );
  const loading =
    !entry && (isRestoring ? detail.isPending : passages.isPending);
  const failed = !entry && (isRestoring ? detail.isError : passages.isError);
  const updateSearch = useCallback(
    (value: string) => {
      const next = value.trim().slice(0, 120);
      if (next === search) return;
      setSelection((current) => current ?? entry);
      setSearch(next);
    },
    [entry, search]
  );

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

  function showTab(next: typeof tab) {
    setTab(next);
    if ((tab === 'list') !== (next === 'list'))
      onListOpenChange?.(next === 'list');
  }

  function choose(item: HadithEntry) {
    setSourceEntryId(undefined);
    setSelection(item);
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches)
      showTab(undefined);
  }

  return (
    <Flex flex="1" minH={0} minW={0} position="relative">
      <ReadingSidebar
        activeTab={tab}
        width={drawerWidth}
        sections={onBookmark ? undefined : ['list']}
        listLabel="Hadiths"
        panelLabel="Hadith sidebar"
        onSelect={(next) => showTab(tab === next ? undefined : next)}
        onTopicsSelect={() => showTab(tab === 'topics' ? undefined : 'topics')}
      >
        {tab === 'list' ? (
          <HadithSidebarList
            rows={{
              items,
              source,
              language,
              activeId: sourceEntryId ?? entryId ?? restoredId,
              onSelect: (id) => {
                const item =
                  items.find((candidate) => candidate.id === id) ??
                  (entry?.id === id ? entry : undefined);
                if (item) choose(item);
              },
              nextPageError: passages.isFetchNextPageError,
              onLoadNext: () =>
                void passages.fetchNextPage({ cancelRefetch: false }),
            }}
            current={entry}
            grade={grade}
            order={order}
            search={searchInput}
            onSearchChange={setSearchInput}
            onSearch={updateSearch}
            onGradeChange={(next) => {
              setSelection((current) => current ?? entry);
              setGrade(next);
            }}
            onOrderChange={(next) => {
              setSelection((current) => current ?? entry);
              setOrder(next);
            }}
            loading={passages.isPending}
            failed={passages.isError}
            hasNext={passages.hasNextPage}
            fetching={passages.isFetching}
            onRetry={() => void passages.refetch()}
          />
        ) : tab && tab !== 'topics' ? (
          <BookAnnotationsList mode={tab} source={source} />
        ) : null}
      </ReadingSidebar>
      <Flex
        ref={bookRoot}
        flex="1"
        minH={0}
        minW={0}
        direction="column"
        css={{ '& [lang="ar"]': { fontFamily: 'ArabicFont' } }}
      >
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
            {hadithCollections[source].title}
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
              void (isRestoring ? detail.refetch() : passages.refetch())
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
                <Text role="status" fontSize="sm" color={icon.default}>
                  {entry.englishStatus === 'pending'
                    ? hadithEnglishStatus.pending
                    : hadithEnglishStatus.unavailable}
                </Text>
              )}
              {entry.sourceEntries && (
                <Stack gap="1" aria-label="Hadith source entries">
                  <Text fontSize="sm" color={icon.default}>
                    {entry.sourceEntries.length} source entries
                  </Text>
                  <Flex gap="1" wrap="wrap">
                    {entry.sourceEntries.map(({ id, label }, index) => (
                      <Button
                        key={id}
                        size="xs"
                        variant={entry.id === id ? 'subtle' : 'ghost'}
                        aria-pressed={entry.id === id}
                        onClick={() => {
                          if (id !== entry.id) setSourceEntryId(id);
                        }}
                      >
                        {label ?? `Source entry ${index + 1}`}
                      </Button>
                    ))}
                  </Flex>
                </Stack>
              )}
              <Heading
                as="h3"
                size="md"
                lang={displayedLanguage}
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
                  lang={displayedLanguage}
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
                    lang={displayedLanguage}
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
                    lang={displayedLanguage}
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
                {index >= 0 && (items[index + 1] || passages.hasNextPage) && (
                  <Button
                    size="xs"
                    variant="outline"
                    loading={!items[index + 1] && passages.isFetchingNextPage}
                    onClick={async () => {
                      const next = items[index + 1];
                      if (next) {
                        choose(next);
                        return;
                      }
                      const result = await passages.fetchNextPage({
                        cancelRefetch: false,
                      });
                      const loaded = uniqueHadithRows(
                        result.data?.pages.flatMap((page) => page.items) ?? []
                      )[index + 1];
                      if (loaded) choose(loaded);
                    }}
                  >
                    {passages.isFetchNextPageError
                      ? 'Retry next hadith'
                      : 'Next'}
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
