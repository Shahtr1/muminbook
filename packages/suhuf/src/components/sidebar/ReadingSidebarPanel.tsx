import { chakra, Flex, Icon } from '@chakra-ui/react';

import { Tooltip } from '@muminbook/web/ui/tooltip';
import { FaComments, FaList } from 'react-icons/fa';
import { BsHighlights } from 'react-icons/bs';
import { useCallback, useId, useState } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';

import { QuranDivisionListContent } from '@muminbook/web/reading/divisions/QuranDivisionListContent';
import type { QuranDivisionSelection } from '@muminbook/web/reading/types';
import type { SuhufPanel } from '../../types';
import { CommentsListContent } from './CommentsListContent';
import { HighlightsListContent } from './HighlightsListContent';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { QuranDivisionType } from '@muminbook/core';
import { WorkspaceResizeHandle } from '../workspace/WorkspaceResizeHandle';
import { workspaceDividerSize } from '../workspace/workspaceAppearance';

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
    icon: BsHighlights,
  },
];

export const ReadingSidebarPanel = ({
  panel,
  paneWidth,
}: {
  panel: SuhufPanel;
  paneWidth: number;
}) => {
  const { border, icon, surface } = useSemanticColors();

  const {
    layout,
    updateLayout,
    selectDivision,
    surahs,
    juzList,
    manzils,
    hizbs,
    rukus,
  } = useSuhufWorkspaceContext();

  const { direction } = panel;
  const contentId = useId();
  const [draftWidth, setDraftWidth] = useState<number>();
  const readingLayouts = layout?.reading || [];
  const readingState = readingLayouts.find((r) => r.direction === direction);

  const activeTab = readingState?.sidebar;
  const isOpen = readingState?.sidebarOpen ?? false;
  const drawerSpace = paneWidth
    ? Math.max(0, Math.floor(paneWidth - Math.min(72, paneWidth / 2 + 6)))
    : 400 + workspaceDividerSize;
  const resizable = drawerSpace >= 80 + workspaceDividerSize;
  const maxWidth = Math.min(
    400,
    drawerSpace - (resizable ? workspaceDividerSize : 0)
  );
  const width = Math.min(
    maxWidth,
    draftWidth ?? readingState?.sidebarWidth ?? 160
  );

  const iconActiveColor = icon.active;
  const iconColor = icon.default;
  const iconHoverGray = icon.hover;
  const bgColor = surface.base;

  const toggleTab = useCallback(
    (tabKey) => {
      const entry = readingLayouts.find((r) => r.direction === direction);

      let newReadingLayouts;

      if (!entry) {
        newReadingLayouts = [
          ...readingLayouts,
          {
            direction,
            sidebar: tabKey,
            sidebarOpen: true,
          },
        ];
      } else {
        const newSidebarOpen =
          entry.sidebar === tabKey ? !entry.sidebarOpen : true;

        newReadingLayouts = readingLayouts.map((r) =>
          r.direction === direction
            ? {
                ...r,
                sidebar: tabKey,
                sidebarOpen: newSidebarOpen,
              }
            : r
        );
      }

      updateLayout({ reading: newReadingLayouts });
    },
    [readingLayouts, direction, updateLayout]
  );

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
            selection={panel.division}
            onSelect={(division: QuranDivisionSelection) =>
              selectDivision(direction, division)
            }
            className={suhufScrollbarClassName}
          />
        );
      case 'comments':
        return <CommentsListContent />;
      case 'highlights':
        return <HighlightsListContent />;
      default:
        return null;
    }
  };

  return (
    <Flex
      m="3px"
      ms={0}
      ps="3px"
      minW={0}
      maxW="25%"
      flexShrink={0}
      position="relative"
      zIndex={3}
    >
      <Flex
        w="30px"
        minW={0}
        flex="0 1 30px"
        bgColor={bgColor}
        align="center"
        flexDir="column"
        border="1px solid"
        borderColor={border.default}
        gap={2}
        py={2}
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
              _hover={{ bg: iconHoverGray }}
              bg={
                activeTab === item.id && isOpen ? iconHoverGray : 'transparent'
              }
              w="80%"
              display="flex"
              justifyContent="center"
              p={1}
              borderRadius="sm"
              cursor="pointer"
              onClick={() => toggleTab(item.id)}
            >
              <Icon
                boxSize={3}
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
          position="absolute"
          top={0}
          insetInlineStart="100%"
          h="100%"
          w={`${width + (resizable ? workspaceDividerSize : 0)}px`}
          minW={0}
          bg={bgColor}
        >
          <Flex
            id={contentId}
            className={suhufScrollbarClassName}
            flex={1}
            minW={0}
            borderBlockWidth="1px"
            borderColor={border.default}
            p={2}
            direction="column"
            overflowY="auto"
          >
            {renderListContent()}
          </Flex>
          {resizable && (
            <WorkspaceResizeHandle
              label={
                direction === 'left'
                  ? 'Resize left book sidebar'
                  : 'Resize right book sidebar'
              }
              controls={contentId}
              vertical
              pixels
              value={width}
              min={80}
              max={maxWidth}
              onPreview={setDraftWidth}
              onCommit={(sidebarWidth) =>
                updateLayout({
                  reading: readingLayouts.map((entry) =>
                    entry.direction === direction
                      ? { ...entry, sidebarWidth }
                      : entry
                  ),
                })
              }
            />
          )}
        </Flex>
      )}
    </Flex>
  );
};
