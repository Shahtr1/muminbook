import { Box, chakra, Flex, Icon } from '@chakra-ui/react';

import { Tooltip } from '../../ui/tooltip';
import { FaComment, FaHighlighter } from 'react-icons/fa';
import { FaArrowPointer } from 'react-icons/fa6';
import { LuMaximize, LuMinimize } from 'react-icons/lu';
import { useContext } from 'react';
import { useSemanticColors } from '../../ui/theme/hooks/useSemanticColors';
import { WindowAppearanceContext } from '../../ui/theme/WindowAppearanceContext';

export const ReadingToolSidebar = ({
  onToolSelect,
  readingFocused = false,
  onToggleReadingFocus,
}: {
  onToolSelect?: (id: string) => void;
  readingFocused?: boolean;
  onToggleReadingFocus?: () => void;
}) => {
  const { border, surface, icon } = useSemanticColors();
  const rail = useContext(WindowAppearanceContext)?.readerRail;

  const bgColor = surface.base;
  const iconColor = icon.default;
  const iconHoverGray = icon.hover;

  const baseTools = [
    {
      label: 'Select text',
      id: 'text-select',
      icon: FaArrowPointer,
    },
    {
      label: 'Add a comment',
      id: 'comment',
      icon: FaComment,
    },
    {
      label: 'Highlight text',
      id: 'highlight',
      icon: FaHighlighter,
    },
  ];

  const fullScreenTool = readingFocused
    ? {
        label: 'Exit full screen',
        id: 'exitFullScreen',
        icon: LuMinimize,
      }
    : {
        label: 'Full screen',
        id: 'fullScreen',
        icon: LuMaximize,
      };

  const handleClick = (id) => {
    if (id === 'fullScreen' || id === 'exitFullScreen')
      onToggleReadingFocus?.();
    onToolSelect?.(id);
  };

  return (
    <Box
      as="nav"
      aria-label="Reading tools"
      h="fit-content"
      flexShrink={0}
      maxW="25%"
      minW={0}
      borderRadius="sm"
      borderWidth={rail ? 0 : '1px'}
      borderColor={border.default}
      m="3px"
    >
      <Flex
        h="100%"
        maxW="100%"
        align="center"
        flexDir="column"
        css={rail?.surface ?? { w: '28px', bg: bgColor, gap: 2, py: 2 }}
      >
        {[...baseTools, fullScreenTool].map((item) => (
          <Tooltip
            key={item.id}
            content={item.label}
            variant="inverted"
            positioning={{
              placement: 'left',
            }}
          >
            <chakra.button
              type="button"
              aria-label={item.label}
              _hover={{ bg: iconHoverGray }}
              display="grid"
              placeItems="center"
              css={
                rail?.button ?? {
                  w: '80%',
                  h: '20px',
                  borderRadius: 'sm',
                  focusVisibleRing: 'inside',
                  cursor: 'pointer',
                }
              }
              onClick={() => handleClick(item.id)}
            >
              <Icon boxSize={3} color={iconColor} asChild>
                <item.icon />
              </Icon>
            </chakra.button>
          </Tooltip>
        ))}
      </Flex>
    </Box>
  );
};
