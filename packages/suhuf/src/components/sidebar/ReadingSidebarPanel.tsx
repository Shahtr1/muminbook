import { chakra, Flex, Icon } from '@chakra-ui/react';

import { Tooltip } from '@muminbook/web/ui/tooltip';
import { FaComments, FaList } from 'react-icons/fa';
import { BsHighlights } from 'react-icons/bs';
import { BookmarksIcon } from '../icons/BookmarksIcon';
import { useId, useSyncExternalStore } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';

import { QuranDivisionListContent } from '@muminbook/web/reading/divisions/QuranDivisionListContent';
import type { QuranDivisionSelection } from '@muminbook/web/reading/types';
import type { SuhufPanel } from '../../types';
import { CommentsListContent } from './CommentsListContent';
import { HighlightsListContent } from './HighlightsListContent';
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
  { label: 'Bookmarks', id: 'bookmarks', icon: BookmarksIcon },
  {
    label: 'Comments',
    id: 'comments',
    icon: FaComments,
  },
  {
    label: 'Highlights',
    id: 'highlights',
    icon: BsHighlights,
  },
] as const;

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
  const { border, icon, surface } = useSemanticColors();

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
  const contentId = useId();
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

  const iconActiveColor = icon.active;
  const iconColor = icon.default;
  const iconHoverGray = icon.hover;
  const sidebarHover = useColorModeValue(
    suhufColors.sidebarHover.light,
    suhufColors.sidebarHover.dark
  );
  const bgColor = surface.base;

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
        return <HighlightsListContent mode="bookmarks" />;
      default:
        return null;
    }
  };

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
        {sidebarTabs.map((item) => (
          <Tooltip
            key={item.id}
            variant="inverted"
            content={item.label}
            positioning={{
              placement: 'right',
            }}
          >
            <chakra.button
              type="button"
              aria-label={item.label}
              aria-pressed={activeTab === item.id && isOpen}
              aria-controls={isOpen ? contentId : undefined}
              _hover={{
                bg:
                  activeTab === item.id && isOpen
                    ? iconHoverGray
                    : sidebarHover,
              }}
              bg={
                activeTab === item.id && isOpen ? iconHoverGray : 'transparent'
              }
              display="flex"
              alignItems="center"
              justifyContent="center"
              css={suhufWindowAppearance.readerRail.button}
              onClick={() => toggleTab(item.id)}
            >
              <Icon
                color={
                  activeTab === item.id && isOpen ? iconActiveColor : iconColor
                }
                asChild
              >
                <item.icon />
              </Icon>
            </chakra.button>
          </Tooltip>
        ))}
      </Flex>

      {isOpen && (
        <Flex
          as="section"
          id={contentId}
          aria-label="Book sidebar"
          position="absolute"
          top={0}
          insetInlineStart="100%"
          h="100%"
          w={`${width}px`}
          minW={0}
          bg={bgColor}
          borderBlockWidth="1px"
          borderInlineEndWidth="1px"
          borderColor={border.default}
        >
          <Flex
            className={suhufScrollbarClassName}
            flex={1}
            minW={0}
            py={2}
            px={activeTab === 'list' ? 0 : 2}
            direction="column"
            overflowY={activeTab === 'list' ? 'auto' : 'hidden'}
          >
            {renderListContent()}
          </Flex>
        </Flex>
      )}
    </Flex>
  );
};
