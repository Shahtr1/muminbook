import {
  Box,
  Button,
  Flex,
  chakra,
  IconButton,
  Link,
  Stack,
  Text,
} from '@chakra-ui/react';
import {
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
import { useReadingSelection } from '@muminbook/web/reading/hooks/useReadingSelection';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import {
  LuArrowLeft,
  LuArrowRight,
  LuChevronDown,
  LuLanguages,
} from 'react-icons/lu';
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
import { tafsirReadingAppearance } from './tafsirReadingAppearance';
import { hadithArabicFont } from '../../fonts/hadithTypography';

type HadithListCursor = { id: number; grade?: HadithGrade; reference?: string };

const pageOrnament = { base: '#86643f', _dark: '#ad926c' };

function uniqueHadithRows(items: HadithEntry[]) {
  const seen = new Set<number>();
  return items.filter((item) => {
    const group = item.sourceEntries?.[0]?.id ?? item.id;
    if (seen.has(group)) return false;
    seen.add(group);
    return true;
  });
}

function HadithPageSection({
  title,
  children,
  defaultOpen,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const { border, icon } = useSemanticColors();
  return (
    <chakra.details
      open={defaultOpen}
      borderTopWidth="1px"
      borderColor={border.default}
      css={{
        '&[open] [data-section-chevron]': { transform: 'rotate(180deg)' },
      }}
    >
      <Flex
        as="summary"
        align="center"
        justify="space-between"
        gap="3"
        py="3"
        cursor="pointer"
        listStyleType="none"
        fontSize="1.1em"
        fontWeight="semibold"
        css={{ '&::-webkit-details-marker': { display: 'none' } }}
      >
        {title}
        <Box as="span" data-section-chevron="" color={icon.default}>
          <LuChevronDown size={16} aria-hidden="true" />
        </Box>
      </Flex>
      <Box pb="4">{children}</Box>
    </chakra.details>
  );
}

function HadithTurnButton({
  direction,
  destination,
  language,
  disabled,
  loading,
  retry,
  onClick,
}: {
  direction: 'previous' | 'next';
  destination?: HadithEntry;
  language: HadithLanguage;
  disabled?: boolean;
  loading?: boolean;
  retry?: boolean;
  onClick: () => void;
}) {
  const { text } = useSemanticColors();
  const previous = direction === 'previous';
  const label = previous
    ? 'Previous hadith'
    : retry
      ? 'Retry next hadith'
      : 'Next hadith';
  const titleLanguage = language === 'en' && destination?.en ? 'en' : 'ar';
  const title = destination?.[titleLanguage]?.title;
  return (
    <Button
      aria-label={label}
      variant="ghost"
      size="sm"
      disabled={disabled}
      loading={loading}
      onClick={onClick}
      flex="1"
      minW={0}
      h="full"
      px="2"
      py="2"
      flexDirection={previous ? 'row' : 'row-reverse'}
      justifyContent="flex-start"
      borderRadius="md"
    >
      <Box as="span" flexShrink={0} aria-hidden="true">
        {previous ? <LuArrowLeft /> : <LuArrowRight />}
      </Box>
      <Stack as="span" gap="0" minW={0} align={previous ? 'start' : 'end'}>
        <Text as="span" fontSize="xs" fontWeight="semibold">
          {label}
        </Text>
        {title && (
          <Text
            as="span"
            truncate
            maxW="full"
            fontSize="xs"
            fontWeight="normal"
            color={text.secondary}
            lang={titleLanguage}
            dir={titleLanguage === 'ar' ? 'rtl' : 'ltr'}
          >
            {title}
          </Text>
        )}
      </Stack>
    </Button>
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
  const { border, icon, surface, text } = useSemanticColors();
  const [tab, setTab] = useState<
    SuhufReadingFileSettings['sidebar'] | 'topics'
  >(initialListOpen ? 'list' : undefined);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [grade, setGrade] = useState<HadithGradeFilter>('all');
  const [order, setOrder] = useState<HadithSortOrder>('number');
  const [selection, setSelection] = useState<HadithEntry>();
  const [sourceEntryId, setSourceEntryId] = useState<number>();
  const [turning, setTurning] = useState<'previous' | 'next'>();
  const [restoredId] = useState(position?.uuid);
  const [language, setLanguage] = useState<HadithLanguage>(
    position?.id.startsWith('hadith-ar-') ? 'ar' : 'en'
  );
  const viewport = useRef<HTMLDivElement>(null);
  const narration = useRef<HTMLDivElement>(null);
  const restoreOffset = useRef(position?.offset ?? 0);
  const passages = useInfiniteQuery({
    queryKey: ['hadith-list', source, search, grade, order],
    staleTime: 60_000,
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
  const switchLanguageLabel =
    language === 'en' ? 'Read in Arabic' : 'Read in English';
  const pageScale = (textScale?.[displayedLanguage] ?? 100) / 100;
  const current = entry?.[displayedLanguage];
  const entryId = entry?.id;
  const activeSource = entry?.collections.some(
    (collection) => collection.source === source
  )
    ? source
    : undefined;
  const collectionNumber = entry?.collections.find(
    ({ source: collection }) => collection === source
  )?.number;
  useReadingSelection(
    narration,
    Boolean(activeSource && onPassageSelect),
    (range) => {
      if (entryId !== undefined)
        onPassageSelect?.(
          entryId,
          displayedLanguage,
          range.getBoundingClientRect()
        );
    }
  );
  const index = items.findIndex(
    (item) =>
      item.id === entryId ||
      item.sourceEntries?.some(({ id }) => id === entryId)
  );
  const previous = index > 0 ? items[index - 1] : undefined;
  const next = index >= 0 ? items[index + 1] : undefined;
  const canFindCurrent =
    index < 0 &&
    !search &&
    Boolean(entry) &&
    (grade === 'all' || grade === entry?.grade) &&
    passages.hasNextPage;
  const location = `${source}:${entryId ?? ''}:${order}:${grade}:${search}`;
  const currentLocation = useRef(location);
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
    currentLocation.current = location;
  }, [location]);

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

  async function turn(direction: 'previous' | 'next') {
    const loadedDestination = direction === 'previous' ? previous : next;
    if (loadedDestination) {
      choose(loadedDestination);
      return;
    }
    if (turning) return;
    setTurning(direction);
    try {
      let pageCount = passages.data?.pages.length ?? 0;
      while (currentLocation.current === location) {
        const result = await passages.fetchNextPage({ cancelRefetch: false });
        if (
          currentLocation.current !== location ||
          result.isError ||
          !result.data ||
          result.data.pages.length <= pageCount
        )
          return;
        pageCount = result.data.pages.length;
        const ordered = uniqueHadithRows(
          result.data.pages.flatMap((page) => page.items)
        );
        const currentIndex = ordered.findIndex(
          (item) =>
            item.id === entryId ||
            item.sourceEntries?.some(({ id }) => id === entryId)
        );
        if (currentIndex >= 0) {
          const destination =
            ordered[currentIndex + (direction === 'previous' ? -1 : 1)];
          if (destination) {
            choose(destination);
            return;
          }
          if (direction === 'previous') return;
        }
        if (!result.hasNextPage) return;
      }
    } finally {
      setTurning(undefined);
    }
  }

  return (
    <Flex flex="1" minH={0} minW={0} position="relative">
      <ReadingSidebar
        activeTab={tab}
        width={drawerWidth}
        drawerBottomInset={entry ? '14' : undefined}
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
          <BookAnnotationsList key={tab} mode={tab} source={source} />
        ) : null}
      </ReadingSidebar>
      <Flex
        ref={bookRoot}
        flex="1"
        minH={0}
        minW={0}
        direction="column"
        css={[
          tafsirReadingAppearance.viewport,
          { '& [lang="ar"]': { fontFamily: hadithArabicFont } },
        ]}
      >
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
              gap={{ base: '5', md: '7' }}
              css={tafsirReadingAppearance.page}
              fontFamily={tafsirReadingAppearance.fontFamily}
              fontSize={`${pageScale}rem`}
              pt={{ base: '6', md: '12' }}
              pb={{ base: '8', md: '12' }}
              px={{ base: '1', md: '2' }}
              overflowWrap="anywhere"
            >
              <Stack as="header" gap="3" textAlign="center">
                <Flex
                  position="relative"
                  align="center"
                  justify="center"
                  px="10"
                  minH="9"
                >
                  {collectionNumber && (
                    <Text
                      fontSize="0.875em"
                      color={pageOrnament}
                      letterSpacing="0.06em"
                      fontVariantNumeric="tabular-nums"
                    >
                      Hadith {collectionNumber}
                    </Text>
                  )}
                  <Tooltip
                    content={switchLanguageLabel}
                    positioning={{ placement: 'left' }}
                  >
                    <IconButton
                      aria-label={switchLanguageLabel}
                      variant="outline"
                      size="sm"
                      boxSize="9"
                      borderRadius="md"
                      borderColor={border.default}
                      bg={surface.base}
                      position="absolute"
                      insetInlineEnd="0"
                      color={text.primary}
                      _hover={{ bg: icon.hover }}
                      css={{ '& svg': { boxSize: '18px' } }}
                      onClick={() =>
                        setLanguage(language === 'en' ? 'ar' : 'en')
                      }
                    >
                      <LuLanguages aria-hidden="true" />
                    </IconButton>
                  </Tooltip>
                </Flex>
                <chakra.h2
                  fontFamily="inherit"
                  fontWeight="medium"
                  fontSize={
                    displayedLanguage === 'ar'
                      ? { base: '2em', md: '2.25em' }
                      : { base: '1.3em', md: '1.5em' }
                  }
                  lineHeight="1.35"
                  textWrap="balance"
                  lang={displayedLanguage}
                  dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
                >
                  {current.title}
                </chakra.h2>
                <Flex
                  align="center"
                  justify="center"
                  gapX="3"
                  gapY="1"
                  wrap="wrap"
                >
                  <Text fontSize="0.875em" color={text.secondary}>
                    {hadithGrades[entry.grade].en} ·{' '}
                    <Box as="span" lang="ar" fontSize="1.25em">
                      {entry.ar.grade || hadithGrades[entry.grade].ar}
                    </Box>
                  </Text>
                </Flex>
                <Flex
                  aria-hidden="true"
                  align="center"
                  justify="center"
                  gap="2.5"
                  mt="1"
                  color={pageOrnament}
                >
                  <Box w="10" borderTopWidth="1px" borderColor="currentColor" />
                  <Box
                    boxSize="1.5"
                    transform="rotate(45deg)"
                    borderWidth="1px"
                    borderColor="currentColor"
                  />
                  <Box w="10" borderTopWidth="1px" borderColor="currentColor" />
                </Flex>
              </Stack>
              {language === 'en' && !entry.en && (
                <Text role="status" fontSize="0.875em" color={icon.default}>
                  {entry.englishStatus === 'pending'
                    ? hadithEnglishStatus.pending
                    : hadithEnglishStatus.unavailable}
                </Text>
              )}
              {entry.sourceEntries && (
                <Stack gap="1" aria-label="Hadith source entries">
                  <Text fontSize="0.875em" color={icon.default}>
                    {entry.sourceEntries.length} source entries
                  </Text>
                  <Flex gap="1" wrap="wrap">
                    {entry.sourceEntries.map(({ id, label }, index) => (
                      <Button
                        key={id}
                        size="xs"
                        fontSize="0.875em"
                        whiteSpace="normal"
                        h="auto"
                        minH="6"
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
              <Box
                ref={narration}
                as="blockquote"
                position="relative"
                data-reading-line=""
                data-reading-passage-uuid={entry.id}
                data-reading-text-offset="0"
                data-reading-edition={entry.editions[displayedLanguage]}
                cursor={
                  activeTool && activeTool !== 'text-select'
                    ? `url("${activeTool === 'highlight' ? highlightCursor : commentCursor}") 3 21, crosshair`
                    : undefined
                }
              >
                <Text
                  data-reading-text=""
                  dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
                  lang={displayedLanguage}
                  whiteSpace="pre-wrap"
                  fontSize={displayedLanguage === 'ar' ? '1.875em' : '1.125em'}
                  lineHeight={displayedLanguage === 'ar' ? '1.85' : '1.75'}
                >
                  {current.text}
                </Text>
              </Box>
              {current.attribution && (
                <Text
                  fontSize={displayedLanguage === 'ar' ? '1.25em' : '0.875em'}
                  color={text.secondary}
                  textAlign="end"
                  lang={displayedLanguage}
                  dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
                >
                  {current.attribution}
                </Text>
              )}
              <Stack gap="0" fontSize="0.9375em" lineHeight="1.75">
                {current.explanation && (
                  <HadithPageSection
                    key={entry.id}
                    title="Explanation"
                    defaultOpen
                  >
                    <Text
                      whiteSpace="pre-wrap"
                      lang={displayedLanguage}
                      dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
                      fontSize={
                        displayedLanguage === 'ar' ? '1.5em' : undefined
                      }
                    >
                      {current.explanation}
                    </Text>
                  </HadithPageSection>
                )}
                {current.lessons.length > 0 && (
                  <HadithPageSection title="Benefits">
                    <Stack
                      as="ul"
                      ps="6"
                      gap="1"
                      listStyleType="disc"
                      lang={displayedLanguage}
                      dir={displayedLanguage === 'ar' ? 'rtl' : 'ltr'}
                      fontSize={
                        displayedLanguage === 'ar' ? '1.5em' : undefined
                      }
                    >
                      {current.lessons.map((lesson, i) => (
                        <li key={i}>{lesson}</li>
                      ))}
                    </Stack>
                  </HadithPageSection>
                )}
                {entry.reference && (
                  <HadithPageSection title="Source references">
                    <Text
                      dir="rtl"
                      lang="ar"
                      whiteSpace="pre-wrap"
                      fontSize="1.5em"
                      lineHeight="1.75"
                    >
                      {entry.reference}
                    </Text>
                  </HadithPageSection>
                )}
              </Stack>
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
                  fontSize="0.875em"
                  href={`https://hadeethenc.com/${displayedLanguage}/browse/hadith/${entry.id}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  HadeethEnc {entry.id}
                </Link>
              </Flex>
            </Stack>
          </Box>
        ) : (
          <Flex flex="1" align="center" justify="center">
            <Text>No matching hadiths.</Text>
          </Flex>
        )}
        {entry && (
          <Flex
            as="nav"
            aria-label="Hadith navigation"
            flexShrink={0}
            minW={0}
            w="full"
            h="14"
            gap="2"
            px={{ base: '3', md: '5' }}
            py="1"
            borderTopWidth="1px"
            borderColor={border.default}
            fontFamily={tafsirReadingAppearance.fontFamily}
            fontSize={`${pageScale}rem`}
          >
            <HadithTurnButton
              direction="previous"
              destination={previous}
              language={language}
              disabled={
                Boolean(turning && turning !== 'previous') ||
                (!previous && !canFindCurrent)
              }
              loading={turning === 'previous'}
              onClick={() => void turn('previous')}
            />
            <HadithTurnButton
              direction="next"
              destination={next}
              language={language}
              disabled={
                Boolean(turning && turning !== 'next') ||
                (!canFindCurrent &&
                  (index < 0 || (!next && !passages.hasNextPage)))
              }
              retry={!next && passages.isFetchNextPageError}
              loading={turning === 'next'}
              onClick={() => void turn('next')}
            />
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
