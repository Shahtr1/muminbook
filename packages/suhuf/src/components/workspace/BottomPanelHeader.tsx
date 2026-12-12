import { chakra, Flex, Icon, Text } from '@chakra-ui/react';
import { IoIosArrowDown, IoIosArrowUp } from 'react-icons/io';
import { useCallback } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { suhufActiveAccent } from '../../suhufIdentity';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';

export const BottomPanelHeader = ({ hasBorder = false }) => {
  const { layout, updateLayout } = useSuhufWorkspaceContext();

  const isOpen = layout?.isBottomTabOpen || false;

  const toggleBottomTab = useCallback(() => {
    updateLayout({ isBottomTabOpen: !isOpen });
  }, [isOpen, updateLayout]);

  const { border, icon, surface } = useSemanticColors();
  const boldColor = icon.active;

  return (
    <chakra.button
      type="button"
      display="flex"
      aria-expanded={isOpen}
      data-testid="suhuf-bottom-panel-header"
      w="100%"
      flexShrink={0}
      justifyContent="space-between"
      alignItems="center"
      gap={1}
      px={2}
      borderBottom="1px solid"
      borderColor={border.default}
      borderTopWidth={hasBorder ? '1px' : undefined}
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
        <Text color={boldColor} cursor="pointer" fontSize="text12" py={1}>
          Debug
        </Text>

        <Text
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

        <Text color={boldColor} cursor="pointer" fontSize="text12" py={1}>
          Code
        </Text>
      </Flex>

      <Icon
        boxSize={5}
        color={boldColor}
        cursor="pointer"
        as={isOpen ? IoIosArrowDown : IoIosArrowUp}
      />
    </chakra.button>
  );
};
