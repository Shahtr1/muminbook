import {
  Badge,
  Button,
  chakra,
  Flex,
  Popover,
  Portal,
  RadioGroup,
  Skeleton,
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
import { DivisionRowFrame } from '@muminbook/web/reading/divisions/DivisionRowFrame';
import { Loader } from '@muminbook/web/ui/Loader';
import { NoMatchingResults } from '@muminbook/web/ui/NoMatchingResults';
import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useSafeBreakpointValue } from '@muminbook/web/ui/hooks/useSafeBreakpointValue';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { LuArrowDownUp, LuInfo } from 'react-icons/lu';
import type { IconType } from 'react-icons';
import { VscFilterFilled } from 'react-icons/vsc';
import { List, useListCallbackRef, type RowComponentProps } from 'react-window';
import { suhufSidebarHover } from '../../suhufIdentity';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { hadithArabicFont } from '../../fonts/hadithTypography';
import { hadithEnglishText } from '../workspace/hadith-reader/hadithPageText';

const gradePalettes = {
  sahih: 'green',
  hasan: 'blue',
  daif: 'orange',
  other: 'purple',
} as const satisfies Record<HadithGrade, string>;

function HadithGradePill({
  grade,
  language = 'en',
}: {
  grade: HadithGrade;
  language?: HadithLanguage;
}) {
  return (
    <Badge
      variant="subtle"
      size="sm"
      borderRadius="full"
      colorPalette={gradePalettes[grade]}
      flexShrink={0}
      px="2"
    >
      {hadithGrades[grade][language]}
    </Badge>
  );
}

export type HadithGradeFilter = HadithGrade | 'all';

const arabicTitleSize = { base: '19px', md: '21px' };
const hadithRowHeight = { base: 108, md: 124 };
const listFadeSize = 10;

function englishFallback(item: HadithEntry, language: HadithLanguage) {
  if (language !== 'en' || item.en) return;
  return item.englishStatus === 'pending'
    ? hadithEnglishStatus.pending
    : hadithEnglishStatus.unavailable;
}

interface HadithRowProps {
  items: readonly HadithEntry[];
  source: HadithCollection;
  language: HadithLanguage;
  activeId?: number;
  onSelect: (id: number) => void;
  nextPageError: boolean;
  onLoadNext: () => void;
}

function isCurrentHadith(item: HadithEntry, activeId?: number) {
  return (
    item.id === activeId ||
    Boolean(item.sourceEntries?.some(({ id }) => id === activeId))
  );
}

function HadithRow({
  index,
  style,
  ariaAttributes,
  items,
  source,
  language,
  activeId,
  onSelect,
  nextPageError,
  onLoadNext,
}: RowComponentProps<HadithRowProps>) {
  const { border, icon, surface, text } = useSemanticColors();
  const item = items[index];
  if (!item) {
    return (
      <Flex
        style={style}
        {...ariaAttributes}
        justify="center"
        align="center"
        minH="20"
      >
        {nextPageError ? (
          <Button variant="ghost" size="xs" onClick={onLoadNext}>
            Retry next page
          </Button>
        ) : (
          <Stack
            role="status"
            aria-label="Loading more hadiths"
            w="full"
            px="2"
            gap="1.5"
          >
            <Flex justify="space-between" aria-hidden="true">
              <Skeleton h="2" w="8" />
              <Skeleton h="2" w="10" />
            </Flex>
            <Skeleton aria-hidden="true" h="2" w="95%" />
            <Skeleton aria-hidden="true" h="2" w="80%" />
            <Skeleton aria-hidden="true" h="2" w="55%" />
          </Stack>
        )}
      </Flex>
    );
  }
  const number = item.collections.find(
    (collection) => collection.source === source
  )?.number;
  const isArabic = language === 'ar';
  const title = isArabic ? item.ar.title : hadithEnglishText(item.en?.title);
  const reason = englishFallback(item, language);
  return (
    <DivisionRowFrame
      style={style}
      ariaAttributes={ariaAttributes}
      isSelected={isCurrentHadith(item, activeId)}
      onClick={() => onSelect(item.id)}
      borderColor={border.default}
      hoverColor={suhufSidebarHover}
      activeColor={icon.hover}
      tooltip={
        <Text
          lang={language}
          dir={isArabic ? 'rtl' : 'ltr'}
          fontFamily={isArabic ? hadithArabicFont : undefined}
          fontSize={isArabic ? arabicTitleSize : undefined}
        >
          {title ?? reason ?? 'Hadith title unavailable in English'}
        </Text>
      }
      tooltipStyles={{
        '--tooltip-bg': surface.base,
        color: text.primary,
        borderWidth: '1px',
        borderColor: border.default,
        borderRadius: 'md',
        boxShadow: 'md',
        maxW: 'min(280px, var(--available-width, 280px))',
        p: '3',
        lineHeight: '1.55',
        overflowWrap: 'anywhere',
      }}
    >
      <Flex
        align="center"
        justify="space-between"
        gap="1"
        fontSize={{ base: '10px', md: '12px' }}
      >
        <Text fontVariantNumeric="tabular-nums" fontWeight="medium">
          {number && `#${number}`}
        </Text>
        <HadithGradePill grade={item.grade} language={language} />
      </Flex>
      {reason && (
        <Text
          color={icon.default}
          fontSize={{ base: '10px', md: '12px' }}
          lineHeight="1.3"
          lineClamp={2}
          textAlign="start"
        >
          {reason}
        </Text>
      )}
      <Text
        lineClamp={isArabic ? 2 : 3}
        lang={language}
        dir={isArabic ? 'rtl' : 'ltr'}
        fontFamily={isArabic ? hadithArabicFont : undefined}
        textAlign="justify"
        w="full"
        lineHeight={isArabic ? '1.35' : '1.4'}
        fontSize={isArabic ? arabicTitleSize : { base: '10px', md: '13px' }}
        fontWeight={{ base: 'normal', md: 'medium' }}
      >
        {title ?? (reason ? null : 'Hadith title unavailable in English')}
      </Text>
      {item.sourceEntries && (
        <Text
          color={icon.default}
          fontSize={{ base: '10px', md: '12px' }}
          textAlign="start"
        >
          {isArabic
            ? `عدد الروايات: ${item.sourceEntries.length}`
            : `${item.sourceEntries.length} source entries`}
        </Text>
      )}
    </DivisionRowFrame>
  );
}

const sortOptions = {
  number: 'Number ascending',
  'number-desc': 'Number descending',
  grade: 'Stronger grades first',
  weakest: 'Weaker grades first',
} satisfies Record<HadithSortOrder, string>;

const gradeOptions = {
  all: 'All grades',
  sahih: <HadithGradePill grade="sahih" />,
  hasan: <HadithGradePill grade="hasan" />,
  daif: <HadithGradePill grade="daif" />,
  other: <HadithGradePill grade="other" />,
} satisfies Record<HadithGradeFilter, ReactNode>;

const gradeDescriptions: Partial<
  Record<HadithGradeFilter, { label: string; text: string }>
> = {
  sahih: {
    label: 'Sahih',
    text: 'Authentic. Meets the strict criteria for sound transmission.',
  },
  hasan: {
    label: 'Hasan',
    text: 'Good. An accepted report graded below Sahih.',
  },
  daif: {
    label: 'Da‘if',
    text: 'Weak. Falls short of the criteria for Sahih or Hasan.',
  },
  other: {
    label: 'Other grades',
    text: 'More specific or qualified grades. See the hadith for its exact grade.',
  },
};

function HadithListMenu<Value extends string>({
  label,
  title,
  choices,
  descriptions,
  value,
  defaultValue,
  icon: MenuIcon,
  onChange,
}: {
  label: string;
  title: string;
  choices: Record<Value, ReactNode>;
  descriptions?: Partial<Record<Value, { label: string; text: string }>>;
  value: Value;
  defaultValue: Value;
  icon: IconType;
  onChange: (value: Value) => void;
}) {
  const { icon, surface, text } = useSemanticColors();
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState<string>();
  const infoId = useId();
  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) setInfo(undefined);
  }
  return (
    <Popover.Root
      open={open}
      onOpenChange={(details) => changeOpen(details.open)}
      positioning={{ placement: 'bottom-end', strategy: 'fixed', gutter: 4 }}
    >
      <Popover.Trigger asChild>
        <chakra.button
          type="button"
          aria-label={label}
          title={label}
          display="grid"
          placeItems="center"
          boxSize="24px"
          flexShrink={0}
          borderRadius="sm"
          cursor="pointer"
          color={value === defaultValue ? icon.default : icon.active}
          bg={value === defaultValue ? undefined : icon.hover}
          _hover={{ bg: suhufSidebarHover }}
          _expanded={{ bg: icon.hover }}
        >
          <MenuIcon size={15} aria-hidden="true" />
        </chakra.button>
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <XPopoverContent
            aria-label={title}
            showArrow
            size="md"
            p="2"
            bg={surface.base}
          >
            <RadioGroup.Root
              value={value}
              size="sm"
              display="flex"
              flexDirection="column"
              onValueChange={(details) => {
                if (
                  details.value === null ||
                  !Object.hasOwn(choices, details.value)
                )
                  return;
                onChange(details.value as Value);
                changeOpen(false);
              }}
            >
              {Object.entries<ReactNode>(choices).map(([key, name]) => {
                const description = descriptions?.[key as Value];
                const expanded = info === key;
                const descriptionId = `${infoId}-${key}`;
                return (
                  <Stack key={key} gap="0">
                    <Flex align="center">
                      <RadioGroup.Item
                        value={key}
                        flex="1"
                        px="2"
                        py="1.5"
                        borderRadius="sm"
                        _hover={{ bg: suhufSidebarHover }}
                      >
                        <RadioGroup.ItemHiddenInput />
                        <RadioGroup.ItemIndicator />
                        <RadioGroup.ItemText>{name}</RadioGroup.ItemText>
                      </RadioGroup.Item>
                      {description && (
                        <chakra.button
                          type="button"
                          aria-label={`About ${description.label}`}
                          title={`About ${description.label}`}
                          aria-expanded={expanded}
                          aria-controls={expanded ? descriptionId : undefined}
                          display="grid"
                          placeItems="center"
                          boxSize="24px"
                          flexShrink={0}
                          borderRadius="sm"
                          color={icon.default}
                          _hover={{ bg: suhufSidebarHover }}
                          onClick={() => setInfo(expanded ? undefined : key)}
                        >
                          <LuInfo size={15} aria-hidden="true" />
                        </chakra.button>
                      )}
                    </Flex>
                    {description && expanded && (
                      <Text
                        id={descriptionId}
                        fontSize="xs"
                        color={text.secondary}
                        px="2"
                        py="1.5"
                      >
                        {description.text}
                      </Text>
                    )}
                  </Stack>
                );
              })}
            </RadioGroup.Root>
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}

export function HadithSidebarList({
  rows,
  current,
  grade,
  order,
  search,
  onGradeChange,
  onOrderChange,
  onSearchChange,
  onSearch,
  loading,
  failed,
  hasNext,
  fetching,
  onRetry,
}: {
  rows: HadithRowProps;
  current?: HadithEntry;
  grade: HadithGradeFilter;
  order: HadithSortOrder;
  search: string;
  onGradeChange: (grade: HadithGradeFilter) => void;
  onOrderChange: (order: HadithSortOrder) => void;
  onSearchChange: (value: string) => void;
  onSearch: (value: string) => void;
  loading: boolean;
  failed: boolean;
  hasNext: boolean;
  fetching: boolean;
  onRetry: () => void;
}) {
  const [list, setList] = useListCallbackRef(null);
  const listKey = `${rows.source}:${grade}:${order}:${search.trim()}`;
  const visible = useRef<{ key: string; stop: number }>(undefined);
  const rowHeight =
    useSafeBreakpointValue(hadithRowHeight) ?? hadithRowHeight.base;
  const { items, activeId, nextPageError, onLoadNext } = rows;
  const currentIndex = items.findIndex((item) =>
    isCurrentHadith(item, activeId)
  );
  const pinned =
    currentIndex < 0 &&
    !search.trim() &&
    (grade === 'all' || current?.grade === grade)
      ? current
      : undefined;
  const displayedItems = pinned ? [pinned, ...items] : items;
  const selectedIndex = pinned ? 0 : currentIndex;
  useLayoutEffect(() => {
    const scroller = list?.element;
    if (
      !scroller ||
      scroller.dataset.hadithList !== listKey ||
      selectedIndex < 0
    )
      return;
    const reveal = () => {
      const { clientHeight, scrollHeight, scrollTop } = scroller;
      if (!clientHeight) return false;
      const rowTop = selectedIndex * rowHeight;
      const scrollEnd = Math.max(0, scrollHeight - clientHeight);
      const visibleTop = scrollTop + (scrollTop > 1 ? listFadeSize : 0);
      const visibleBottom =
        scrollTop +
        clientHeight -
        (scrollTop < scrollEnd - 1 ? listFadeSize : 0);
      if (rowTop < visibleTop || rowTop + rowHeight > visibleBottom) {
        scroller.scrollTop = Math.max(
          0,
          Math.min(scrollEnd, rowTop - (clientHeight - rowHeight) / 2)
        );
      }
      return true;
    };
    if (reveal()) return;
    const observer = new ResizeObserver(() => {
      if (reveal()) observer.disconnect();
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [list, listKey, rowHeight, selectedIndex]);
  const loadIfNearEnd = useCallback(() => {
    if (
      hasNext &&
      !fetching &&
      !nextPageError &&
      visible.current?.key === listKey &&
      visible.current.stop >= displayedItems.length - 4
    )
      onLoadNext();
  }, [
    fetching,
    hasNext,
    displayedItems.length,
    listKey,
    nextPageError,
    onLoadNext,
  ]);
  useEffect(loadIfNearEnd, [loadIfNearEnd]);
  const onRowsRendered = useCallback(
    ({ stopIndex }: { stopIndex: number }) => {
      visible.current = { key: listKey, stop: stopIndex };
      loadIfNearEnd();
    },
    [listKey, loadIfNearEnd]
  );
  return (
    <Flex flex="1" minH={0} direction="column" gap="1">
      <Flex gap="1" align="center" ps="2" pe="1" flexShrink={0}>
        <XSearch
          size="xs"
          placeholder="Search hadiths"
          value={search}
          onChange={onSearchChange}
          onSearch={onSearch}
        />
        <HadithListMenu
          label="Sort hadiths"
          title="Sort hadiths"
          choices={sortOptions}
          value={order}
          defaultValue="number"
          icon={LuArrowDownUp}
          onChange={onOrderChange}
        />
        <HadithListMenu
          label="Filter hadith grades"
          title="Hadith grades"
          choices={gradeOptions}
          descriptions={gradeDescriptions}
          value={grade}
          defaultValue="all"
          icon={VscFilterFilled}
          onChange={onGradeChange}
        />
      </Flex>
      {loading ? (
        <Loader flex="1" minH={0} />
      ) : failed && !rows.items.length ? (
        <SomethingWentWrong transparent flex="1" minH={0} onRetry={onRetry} />
      ) : !rows.items.length ? (
        <NoMatchingResults
          flex="1"
          minH={0}
          title="No matching hadiths"
          fontSize="sm"
        />
      ) : (
        <ScrollFade
          flex="1"
          ps="2"
          scrollElement={list?.element ?? null}
          fadeSize={listFadeSize}
        >
          <List
            key={listKey}
            listRef={setList}
            data-hadith-list={listKey}
            aria-label="Hadith results"
            className={suhufScrollbarClassName}
            style={{ height: '100%', width: '100%' }}
            rowComponent={HadithRow}
            rowProps={{ ...rows, items: displayedItems }}
            rowCount={displayedItems.length + (hasNext ? 1 : 0)}
            rowHeight={rowHeight}
            rowKey={(index) => displayedItems[index]?.id ?? 'pending'}
            overscanCount={2}
            onRowsRendered={onRowsRendered}
          />
        </ScrollFade>
      )}
    </Flex>
  );
}
