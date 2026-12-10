import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Box, chakra, Flex, Portal } from '@chakra-ui/react';

import { List, useListRef, type RowComponentProps } from 'react-window';
import { VscFilterFilled } from 'react-icons/vsc';

import { XSearch } from '@/ui/XSearch';
import type {
  QuranDivision,
  QuranDivisionSelection,
} from '@/features/reading/types';
import { QuranDivisionType } from '@muminbook/shared';
import { QURAN_DIVISION_LABELS } from '@/features/reading/divisions/quranDivisionLabels';
import { QuranDivisionFilter } from '@/features/reading/divisions/QuranDivisionFilter';
import { useClickOutside } from '@/ui/hooks/useClickOutside';
import { useFloatingPosition } from '@/ui/hooks/useFloatingPosition';
import JuzRow from '@/features/reading/divisions/JuzRow';
import SurahRow from '@/features/reading/divisions/SurahRow';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@/ui/theme/hooks/useWindowInputAppearance';
import { OtherDivisionRow } from '@/features/reading/divisions/OtherDivisionRow';
import { NoMatchingResults } from '@/ui/NoMatchingResults';

type QuranDivisionListProps = {
  divisions: Record<QuranDivisionType, readonly QuranDivision[]>;
  selection?: QuranDivisionSelection;
  onSelect: (selection: QuranDivisionSelection) => void;
  className?: string;
};

export const QuranDivisionListContent = ({
  divisions,
  selection,
  onSelect,
  className,
}: QuranDivisionListProps) => {
  // Wait until the scroll container has measured its viewport.
  const [listHeight, setListHeight] = useState(0);

  /* =========================================================
     COLOR MODES
     ========================================================= */

  const { border, surface, icon } = useSemanticColors();
  const windowInput = useWindowInputAppearance();

  const bgContentColor = surface.content;
  const infoColor = icon.default;
  const hoverColor = icon.hover;
  const borderColor = border.default;

  const divisionNumber = selection?.divisionNumber ?? 1;
  const divisionType = selection?.divisionType ?? QuranDivisionType.Surah;
  const selectedDivisionLabel = QURAN_DIVISION_LABELS[divisionType];
  const items = divisions[divisionType];

  const listRef = useListRef(null);

  /* =========================================================
     FILTER STATE
     ========================================================= */

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const filterPanelRef = useRef<HTMLDivElement>(null);

  /**
   * Positions floating filter panel.
   */
  const position = useFloatingPosition({
    anchorRef: filterButtonRef,
    isOpen: isFilterOpen,
    offset: 15,
    direction: 'right',
  });

  /**
   * Close filter when clicking outside.
   */
  useClickOutside([filterPanelRef, filterButtonRef], () =>
    setIsFilterOpen(false)
  );

  const handleDivisionTypeChange = (divisionType: QuranDivisionType) => {
    onSelect({ divisionType, divisionNumber: 1 });
    setIsFilterOpen(false);
    setSearchQuery('');
  };

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return items;

    return items.filter((item) => {
      const searchableText = [
        item?.uuid,
        item?.number,
        item?.transliteration,
        item?.name,
        item?.meaning,
        item?.label,
        item?.revelationPlace,
        item?.totalAyat,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [items, searchQuery]);

  /* =========================================================
     SCROLL EFFECT
     ========================================================= */

  /**
   * This effect scrolls to the currently active division.
   *
   * It runs when:
   * - divisionNumber changes
   * - divisionType changes
   * - filtered items change
   * - listHeight becomes available
   *
   * Guards prevent premature scrolling.
   */
  useEffect(() => {
    if (!listRef.current) return; // List not mounted yet
    if (!filteredItems.length) return; // No data yet
    if (!listHeight) return; // Height not measured yet

    const index = filteredItems.findIndex(
      (i) => String(i.uuid) === String(divisionNumber)
    );

    if (index >= 0) {
      listRef.current.scrollToRow({ index, align: 'smart' });
    }
  }, [divisionNumber, divisionType, filteredItems, listHeight]);

  /* =========================================================
     ROW RENDERER (Virtualized)
     ========================================================= */

  /**
   * Memoized row renderer for performance.
   * react-window reuses row components heavily.
   */
  const Row = useCallback(
    ({ index, style, ariaAttributes }: RowComponentProps) => {
      const item = filteredItems[index];
      if (!item) return null;

      const isSelected = String(item.uuid) === String(divisionNumber);

      const handleClick = (e) => {
        e.stopPropagation();

        onSelect({ divisionType, divisionNumber: item.uuid });
      };

      // Render Surah-specific UI or generic row
      if (divisionType === QuranDivisionType.Surah) {
        return (
          <SurahRow
            surah={item}
            style={style}
            ariaAttributes={ariaAttributes}
            isSelected={isSelected}
            onClick={handleClick}
            borderColor={borderColor}
            hoverColor={hoverColor}
            infoColor={infoColor}
          />
        );
      }

      if (divisionType === QuranDivisionType.Juz) {
        return (
          <JuzRow
            item={item}
            style={style}
            ariaAttributes={ariaAttributes}
            isSelected={isSelected}
            onClick={handleClick}
            borderColor={borderColor}
            hoverColor={hoverColor}
            infoColor={infoColor}
          />
        );
      }

      return (
        <OtherDivisionRow
          item={item}
          style={style}
          ariaAttributes={ariaAttributes}
          isSelected={isSelected}
          onClick={handleClick}
          borderColor={borderColor}
          hoverColor={hoverColor}
          infoColor={infoColor}
        />
      );
    },
    [
      filteredItems,
      divisionNumber,
      divisionType,
      onSelect,
      borderColor,
      hoverColor,
      infoColor,
    ]
  );

  const ITEM_SIZE = 50;

  /* =========================================================
     RENDER
     ========================================================= */

  return (
    <>
      <Flex direction="column" w="100%" h="100%" gap={1}>
        {/* Search + Filter Header */}
        <Flex gap={1} align="center">
          <XSearch
            bgColor={windowInput ? undefined : bgContentColor}
            size="xs"
            expand={false}
            placeholder="Search"
            value={searchQuery}
            onChange={setSearchQuery}
            onClear={() => setSearchQuery('')}
          />

          <chakra.button
            type="button"
            aria-label="Filter Quran divisions"
            aria-expanded={isFilterOpen}
            ref={filterButtonRef}
            onClick={() => setIsFilterOpen((p) => !p)}
            cursor="pointer"
          >
            <VscFilterFilled size={15} />
          </chakra.button>
        </Flex>

        {/* Virtualized List */}
        <Flex flex={1} minH={0}>
          {filteredItems.length === 0 && searchQuery.trim() ? (
            <NoMatchingResults
              height="100%"
              width="100%"
              title={`No matching ${selectedDivisionLabel}`}
              fontSize="sm"
            />
          ) : (
            <List
              listRef={listRef}
              className={className}
              style={{ height: '100%', width: '100%' }}
              onResize={({ height }) => setListHeight(height)}
              rowCount={filteredItems.length}
              rowHeight={ITEM_SIZE}
              rowComponent={Row}
              rowProps={{}}
              overscanCount={2}
            />
          )}
        </Flex>
      </Flex>

      {/* Floating Filter Panel */}
      {isFilterOpen && position && (
        <Portal>
          <Box
            ref={filterPanelRef}
            position="absolute"
            top={`${position.top}px`}
            left={`${position.left}px`}
            zIndex={9999}
            bg={bgContentColor}
            border="1px solid"
            borderColor={borderColor}
          >
            <QuranDivisionFilter
              value={divisionType}
              onChange={handleDivisionTypeChange}
            />
          </Box>
        </Portal>
      )}
    </>
  );
};
