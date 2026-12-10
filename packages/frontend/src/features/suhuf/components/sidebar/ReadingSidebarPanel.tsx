import { chakra, Flex, Icon } from '@chakra-ui/react';

import { Tooltip } from '@/components/ui/tooltip';
import { FaComments, FaList } from 'react-icons/fa';
import { BsHighlights } from 'react-icons/bs';
import { useCallback } from 'react';
import { useSuhufWorkspaceContext } from '@/features/suhuf/SuhufWorkspaceContext';

import { QuranDivisionListContent } from '@/features/reading/divisions/QuranDivisionListContent';
import type { QuranDivisionSelection } from '@/features/reading/types';
import type { SuhufPanel } from '@/features/suhuf/types';
import { CommentsListContent } from '@/features/suhuf/components/sidebar/CommentsListContent';
import { HighlightsListContent } from '@/features/suhuf/components/sidebar/HighlightsListContent';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarClassName } from '@/features/suhuf/components/scrollbar/SuhufScrollbar';
import { QuranDivisionType } from '@muminbook/shared';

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

export const ReadingSidebarPanel = ({ panel }: { panel: SuhufPanel }) => {
  const { border, icon, surface } = useSemanticColors();

  const {
    layout,
    panels,
    updateLayout,
    updatePanels,
    surahs,
    juzList,
    manzils,
    hizbs,
    rukus,
  } = useSuhufWorkspaceContext();

  const { direction } = panel;
  const readingLayouts = layout?.reading || [];
  const readingState = readingLayouts.find((r) => r.direction === direction);

  const activeTab = readingState?.sidebar;
  const isOpen = readingState?.sidebarOpen ?? false;

  const iconActiveColor = icon.active;
  const iconColor = icon.default;
  const iconHoverGray = icon.hover;
  const bgColor = surface.base;
  const bgContentColor = surface.content;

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

  const selectDivision = useCallback(
    (division: QuranDivisionSelection) => {
      updatePanels(
        panels.map((pane) =>
          pane.direction === direction
            ? { ...pane, active: true, division }
            : { ...pane, active: false }
        )
      );
    },
    [direction, panels, updatePanels]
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
            onSelect={selectDivision}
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
    <Flex m="3px" marginLeft={0} position="relative" zIndex={3}>
      {/* Sidebar hider - workaround */}
      <Flex w="3px" bgColor={bgContentColor} zIndex={2}></Flex>

      {/* Icon bar */}
      <Flex
        w="30px"
        bgColor={bgColor}
        align="center"
        flexDir="column"
        border="1px solid"
        borderColor={border.default}
        gap={2}
        py={2}
        zIndex={2}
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

      {/* Sidebar content */}
      <Flex
        className={suhufScrollbarClassName}
        position="absolute"
        top={0}
        left="30px"
        h="100%"
        w="160px"
        bgColor={bgColor}
        border="1px solid"
        borderLeft="none"
        borderColor={border.default}
        borderTopRightRadius="sm"
        borderBottomRightRadius="sm"
        p={2}
        flexDir="column"
        overflowY="auto"
        transition="transform 0.2s ease-in-out"
        transform={isOpen ? 'translateX(0)' : 'translateX(-160px)'}
        zIndex={1}
      >
        {renderListContent()}
      </Flex>
    </Flex>
  );
};
