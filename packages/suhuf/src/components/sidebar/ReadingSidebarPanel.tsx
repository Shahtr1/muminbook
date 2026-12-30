import { chakra, Flex, type FlexProps } from '@chakra-ui/react';

import { Tooltip } from '@muminbook/web/ui/tooltip';
import { FaComments, FaHighlighter, FaList, FaTags } from 'react-icons/fa';
import { BookmarksIcon } from '../icons/BookmarksIcon';
import { useId, useSyncExternalStore, type ReactNode } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';

import { QuranDivisionListContent } from '@muminbook/web/reading/divisions/QuranDivisionListContent';
import type { QuranDivisionSelection } from '@muminbook/web/reading/types';
import type { SuhufPanel } from '../../types';
import { CommentsListContent } from './CommentsListContent';
import { HighlightsListContent } from './HighlightsListContent';
import { BookAnnotationsList } from './BookAnnotationsList';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useSafeBreakpointValue } from '@muminbook/web/ui/hooks/useSafeBreakpointValue';
import { useColorModeValue } from '@muminbook/web/ui/theme/ColorMode';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { QuranDivisionType, type QuranDivisionColors } from '@muminbook/core';
import type { ReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import {
  suhufReadingRailWidth,
  suhufWindowAppearance,
} from '../../suhufIdentity';
import { suhufColors } from '../../suhufColors';
import { readingFileKey } from '../../workspaceTabs';
import type { SuhufReadingFileSettings } from '../../types';
import { workspaceFrame } from '../workspace/workspaceAppearance';

const railInset = '3px';
const sidebarContentWidth = { base: 160, md: 240 };

const sidebarTabs = [
  { label: 'List', id: 'list', icon: FaList },
  {
    label: 'Comments',
    id: 'comments',
    icon: FaComments,
  },
  {
    label: 'Highlights',
    id: 'highlights',
    icon: FaHighlighter,
  },
  { label: 'Bookmarks', id: 'bookmarks', icon: BookmarksIcon },
] as const;
const topicsTab = { label: 'Topics', id: 'topics', icon: FaTags } as const;

export const ReadingSidebarPanel = ({
  panel,
  paneWidth,
  passageStore,
  filterType,
  divisionColors,
  onSelectDivision,
}: {
  panel: SuhufPanel;
  paneWidth: number;
  passageStore: ReadingPassageStore;
  filterType: QuranDivisionType;
  divisionColors?: QuranDivisionColors;
  onSelectDivision: (division: QuranDivisionSelection) => void;
}) => {
  const {
    readingFiles,
    updateReadingFile,
    selectDivisionFilter,
    surahs,
    juzList,
    manzils,
    hizbs,
    rukus,
  } = useSuhufWorkspaceContext();

  const { direction } = panel;
  const readingState = panel.source
    ? readingFiles[readingFileKey(panel.source)]
    : undefined;

  const activeTab = readingState?.sidebar;
  const isOpen = readingState?.sidebarOpen ?? false;
  const divisionNumber = useSyncExternalStore(passageStore.subscribe, () =>
    isOpen && activeTab === 'list'
      ? passageStore.getPassage()?.divisions[filterType]
      : undefined
  );
  const railWidth =
    useSafeBreakpointValue(suhufReadingRailWidth) ?? suhufReadingRailWidth.base;
  const preferredWidth =
    useSafeBreakpointValue(sidebarContentWidth) ?? sidebarContentWidth.base;
  const width = paneWidth
    ? Math.max(
        0,
        Math.min(
          preferredWidth,
          Math.floor(
            paneWidth - Math.min(railWidth * 2 + 12, paneWidth / 2 + 6)
          )
        )
      )
    : preferredWidth;

  const sidebarHover = useColorModeValue(
    suhufColors.sidebarHover.light,
    suhufColors.sidebarHover.dark
  );

  function toggleTab(tabKey: NonNullable<SuhufReadingFileSettings['sidebar']>) {
    if (!panel.source) return;
    updateReadingFile(panel.source, (settings) => ({
      sidebar: tabKey,
      sidebarOpen: settings.sidebar !== tabKey || !settings.sidebarOpen,
    }));
  }

  const renderListContent = () => {
    if (!isOpen) return null;

    switch (activeTab) {
      case 'list':
        return (
          <QuranDivisionListContent
            divisions={{
              [QuranDivisionType.Surah]: surahs,
              [QuranDivisionType.Juz]: juzList,
              [QuranDivisionType.Manzil]: manzils,
              [QuranDivisionType.Hizb]: hizbs,
              [QuranDivisionType.Ruku]: rukus,
            }}
            selection={
              divisionNumber !== undefined
                ? { divisionType: filterType, divisionNumber }
                : panel.division
            }
            filterType={filterType}
            divisionColors={divisionColors}
            hoverBackground={sidebarHover}
            onSelect={onSelectDivision}
            onFilterChange={(type) => selectDivisionFilter(direction, type)}
            className={suhufScrollbarClassName}
          />
        );
      case 'comments':
        return <CommentsListContent />;
      case 'highlights':
        return <HighlightsListContent />;
      case 'bookmarks':
        return <BookAnnotationsList key="bookmarks" mode="bookmarks" />;
      default:
        return null;
    }
  };

  return (
    <ReadingSidebar
      activeTab={isOpen ? activeTab : undefined}
      width={width}
      onSelect={toggleTab}
    >
      {renderListContent()}
    </ReadingSidebar>
  );
};

type ReadingSidebarTab = (typeof sidebarTabs)[number]['id'];

export function ReadingSidebar({
  activeTab,
  width,
  onSelect,
  children,
  sections,
  panelLabel = 'Book sidebar',
  listLabel = 'List',
  onTopicsSelect,
  drawerBottomInset,
}: {
  activeTab?: ReadingSidebarTab | 'topics';
  width?: number;
  onSelect: (tab: ReadingSidebarTab) => void;
  children: ReactNode;
  sections?: readonly ReadingSidebarTab[];
  panelLabel?: string;
  listLabel?: string;
  onTopicsSelect?: () => void;
  drawerBottomInset?: FlexProps['bottom'];
}) {
  const contentId = useId();
  const { border, icon, surface } = useSemanticColors();
  const sidebarHover = useColorModeValue(
    suhufColors.sidebarHover.light,
    suhufColors.sidebarHover.dark
  );
  return (
    <Flex
      m={railInset}
      ms={0}
      ps={railInset}
      minW={0}
      maxW="25%"
      flexShrink={0}
      position="relative"
      zIndex={3}
    >
      <Flex
        minW={0}
        flex="0 1 auto"
        align="center"
        flexDir="column"
        borderEndStartRadius={`calc(${workspaceFrame.borderRadius} - ${railInset} - 1px)`}
        css={suhufWindowAppearance.readerRail.surface}
      >
        {(onTopicsSelect
          ? [sidebarTabs[0], topicsTab, ...sidebarTabs.slice(1)]
          : sidebarTabs
        )
          .filter(
            ({ id }) => id === 'topics' || !sections || sections.includes(id)
          )
          .map((item) =>
            item.id === 'list' ? { ...item, label: listLabel } : item
          )
          .map((item) => (
            <Tooltip
              key={item.id}
              content={item.label}
              positioning={{
                placement: 'right',
              }}
            >
              <chakra.button
                type="button"
                aria-label={item.label}
                aria-pressed={activeTab === item.id}
                aria-controls={activeTab ? contentId : undefined}
                _hover={{
                  bg: activeTab === item.id ? icon.hover : sidebarHover,
                }}
                bg={activeTab === item.id ? icon.hover : 'transparent'}
                display="grid"
                placeItems="center"
                color={activeTab === item.id ? icon.active : icon.default}
                css={suhufWindowAppearance.readerRail.button}
                onClick={() => {
                  if (item.id === 'topics') onTopicsSelect?.();
                  else onSelect(item.id);
                }}
              >
                <item.icon aria-hidden="true" focusable="false" />
              </chakra.button>
            </Tooltip>
          ))}
      </Flex>

      {activeTab && (
        <Flex
          as="section"
          id={contentId}
          aria-label={panelLabel}
          position="absolute"
          top={0}
          insetInlineStart="100%"
          bottom={drawerBottomInset ?? 0}
          w={
            width === undefined
              ? {
                  base: `${sidebarContentWidth.base}px`,
                  md: `${sidebarContentWidth.md}px`,
                }
              : `${width}px`
          }
          minW={0}
          bg={surface.base}
          borderBlockWidth="1px"
          borderInlineEndWidth="1px"
          borderColor={border.default}
        >
          <Flex
            className={suhufScrollbarClassName}
            flex={1}
            minW={0}
            minH={0}
            py={2}
            px={activeTab === 'list' ? 0 : 2}
            direction="column"
            overflowY={activeTab === 'list' ? 'auto' : 'hidden'}
          >
            {children}
          </Flex>
        </Flex>
      )}
    </Flex>
  );
}
