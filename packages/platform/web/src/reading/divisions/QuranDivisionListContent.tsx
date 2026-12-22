import { createNameSearch, getSurahSearchAliases } from '@muminbook/core';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { chakra, Flex, Popover, Portal } from '@chakra-ui/react';

import { List, useListCallbackRef, type RowComponentProps } from 'react-window';
import { VscFilterFilled } from 'react-icons/vsc';

import { XSearch } from '../../ui/XSearch';
import { XPopoverContent } from '../../ui/XPopoverContent';
import type { QuranDivision, QuranDivisionSelection } from '../types';
import { QuranDivisionType, type QuranDivisionColors } from '@muminbook/core';
import { QURAN_DIVISION_LABELS } from './quranDivisionLabels';
import { QuranDivisionFilter } from './QuranDivisionFilter';
import JuzRow from './JuzRow';
import SurahRow from './SurahRow';
import { useSemanticColors } from '../../ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '../../ui/theme/hooks/useWindowInputAppearance';
import { OtherDivisionRow } from './OtherDivisionRow';
import { NoMatchingResults } from '../../ui/NoMatchingResults';
import { ScrollFade } from '../../ui/ScrollFade';
import { divisionRowHeight } from './DivisionRowFrame';
import { useSafeBreakpointValue } from '../../ui/hooks/useSafeBreakpointValue';

type QuranDivisionListProps = {
  divisions: Record<QuranDivisionType, readonly QuranDivision[]>;
  selection?: QuranDivisionSelection;
  filterType?: QuranDivisionType;
  divisionColors?: QuranDivisionColors;
  hoverBackground?: string;
  onSelect: (selection: QuranDivisionSelection) => void;
  onFilterChange?: (type: QuranDivisionType) => void;
  className?: string;
};

export const QuranDivisionListContent = ({
  divisions,
  selection,
  filterType,
  divisionColors,
  hoverBackground,
  onSelect,
  onFilterChange,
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
  const hoverColor = hoverBackground ?? icon.hover;
  const activeColor = icon.hover;
  const borderColor = border.default;

  const divisionNumber = selection?.divisionNumber ?? 1;
  const divisionType =
    filterType ?? selection?.divisionType ?? QuranDivisionType.Surah;
  const selectedDivisionLabel = QURAN_DIVISION_LABELS[divisionType];
  const items = divisions[divisionType];
  const rowHeights =
    divisionType === QuranDivisionType.Surah ||
    divisionType === QuranDivisionType.Juz
      ? divisionRowHeight.twoLine
      : divisionRowHeight.singleLine;
  const rowHeight = useSafeBreakpointValue(rowHeights) ?? rowHeights.base;

  const [list, setList] = useListCallbackRef(null);

  /* =========================================================
     FILTER STATE
     ========================================================= */

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleDivisionTypeChange = (divisionType: QuranDivisionType) => {
    if (onFilterChange) onFilterChange(divisionType);
    else onSelect({ divisionType, divisionNumber: 1 });
    setIsFilterOpen(false);
    setSearchQuery('');
  };

  const filteredItems = useMemo(
    () =>
      createNameSearch(searchQuery).filter(items, (item) => [
        item.uuid,
        item.number,
        item.transliteration,
        item.name,
        item.meaning,
        item.label,
        item.revelationPlace,
        item.totalAyat,
        divisionType + ' ' + item.uuid,
        ...(divisionType === QuranDivisionType.Surah
          ? getSurahSearchAliases(item.uuid)
          : []),
      ]),
    [divisionType, items, searchQuery]
  );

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
    if (!list) return; // List not mounted yet
    if (!filteredItems.length) return; // No data yet
    if (!listHeight) return; // Height not measured yet

    const index = filteredItems.findIndex(
      (i) => String(i.uuid) === String(divisionNumber)
    );

    if (index >= 0) {
      list.scrollToRow({ index, align: 'smart' });
    }
  }, [
    divisionNumber,
    divisionType,
    filteredItems,
    listHeight,
    list,
    rowHeight,
  ]);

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
            activeColor={activeColor}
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
            activeColor={activeColor}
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
          activeColor={activeColor}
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
      activeColor,
      infoColor,
    ]
  );

  /* =========================================================
     RENDER
     ========================================================= */

  return (
    <>
      <Flex direction="column" w="100%" h="100%" gap={1}>
        {/* Search + Filter Header */}
        <Flex gap={1} align="center" ps={2} pe={1}>
          <XSearch
            bgColor={windowInput ? undefined : bgContentColor}
            size="xs"
            expand={false}
            placeholder={
              divisionType === QuranDivisionType.Surah
                ? 'Search surahs'
                : `Find a ${selectedDivisionLabel}`
            }
            value={searchQuery}
            onChange={setSearchQuery}
            onClear={() => setSearchQuery('')}
          />

          <Popover.Root
            open={isFilterOpen}
            onOpenChange={({ open }) => setIsFilterOpen(open)}
            positioning={{ placement: 'right-start', gutter: 2 }}
          >
            <Popover.Trigger asChild>
              <chakra.button
                type="button"
                aria-label="Filter Quran divisions"
                cursor="pointer"
                display="grid"
                placeItems="center"
                boxSize="24px"
                flexShrink={0}
                borderRadius="sm"
                color={icon.default}
                _hover={{ bg: hoverColor, color: icon.active }}
                _expanded={{ bg: activeColor, color: icon.active }}
              >
                <VscFilterFilled size={15} />
              </chakra.button>
            </Popover.Trigger>
            <Portal>
              <Popover.Positioner>
                <XPopoverContent
                  aria-label="Filter Quran divisions"
                  css={{ '--popover-size': '96px' }}
                  minW={0}
                  maxW="var(--available-width)"
                  p={1}
                  bg={surface.base}
                  borderRadius="sm"
                  shadow="sm"
                >
                  <QuranDivisionFilter
                    value={divisionType}
                    onChange={handleDivisionTypeChange}
                    divisionColors={divisionColors}
                    hoverBackground={hoverColor}
                  />
                </XPopoverContent>
              </Popover.Positioner>
            </Portal>
          </Popover.Root>
        </Flex>

        {/* Virtualized List */}
        <ScrollFade
          flex={1}
          ps={2}
          scrollElement={list?.element ?? null}
          fadeSize={10}
        >
          {filteredItems.length === 0 && searchQuery.trim() ? (
            <NoMatchingResults
              height="100%"
              width="100%"
              title={`No matching ${selectedDivisionLabel}`}
              fontSize="sm"
            />
          ) : (
            <List
              listRef={setList}
              className={className}
              style={{ height: '100%', width: '100%' }}
              onResize={({ height }) => setListHeight(height)}
              rowCount={filteredItems.length}
              rowHeight={rowHeight}
              rowComponent={Row}
              rowProps={{}}
              overscanCount={2}
            />
          )}
        </ScrollFade>
      </Flex>
    </>
  );
};
