import { Flex, Icon, Text } from '@chakra-ui/react';
import { IoIosArrowDown, IoIosArrowUp } from 'react-icons/io';
import { useCallback } from 'react';
import { useSuhufWorkspaceContext } from '@/features/suhuf/SuhufWorkspaceContext';
import { suhufActiveAccent } from '@/features/suhuf/suhufIdentity';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';

export const BottomPanelHeader = ({ hasBorder = false, readings = [] }) => {
  const { layout, updateLayout } = useSuhufWorkspaceContext();

  const isOpen = layout?.isBottomTabOpen || false;

  const toggleBottomTab = useCallback(() => {
    updateLayout({ isBottomTabOpen: !isOpen });
  }, [isOpen, updateLayout]);

  const { border, icon, surface } = useSemanticColors();
  const boldColor = icon.active;

  return (
    <Flex
      data-testid="suhuf-bottom-panel-header"
      w="100%"
      flexShrink={0}
      justify="space-between"
      align="center"
      gap={1}
      px={2}
      borderBottom="1px solid"
      borderColor={border.default}
      borderTopWidth={hasBorder ? '3px' : undefined}
      borderTopColor={hasBorder ? surface.gutter : undefined}
      onClick={toggleBottomTab}
    >
      <Flex
        className={suhufScrollbarClassName}
        w="100%"
        gap={5}
        overflowX="auto"
        flex="1"
      >
        <Text variant="wn" cursor="pointer" fontSize="text12" py={1}>
          Debug
        </Text>

        <Text
          variant="wn"
          cursor="pointer"
          fontSize="text12"
          color={suhufActiveAccent}
          py={1}
          px={2}
          borderBottom="2px solid"
          borderBottomColor={suhufActiveAccent}
        >
          Terminal
        </Text>

        <Text variant="wn" cursor="pointer" fontSize="text12" py={1}>
          Code
        </Text>
      </Flex>

      <Icon
        boxSize={5}
        color={boldColor}
        cursor="pointer"
        as={isOpen ? IoIosArrowDown : IoIosArrowUp}
      />
    </Flex>
  );
};
