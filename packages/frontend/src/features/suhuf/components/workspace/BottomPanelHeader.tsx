import { Flex, Icon, Text } from '@chakra-ui/react';
import { IoIosArrowDown, IoIosArrowUp } from 'react-icons/io';
import { useCallback } from 'react';
import { useSuhufWorkspaceContext } from '@/features/suhuf/SuhufWorkspaceContext';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';

export const BottomPanelHeader = ({ hasBorder = false, readings = [] }) => {
  const { layout, updateLayout } = useSuhufWorkspaceContext();

  const isOpen = layout?.isBottomTabOpen || false;

  const toggleBottomTab = useCallback(() => {
    updateLayout({ isBottomTabOpen: !isOpen });
  }, [isOpen, updateLayout]);

  const { border, icon } = useSemanticColors();
  const boldColor = icon.active;

  return (
    <Flex
      w="100%"
      justify="space-between"
      align="center"
      gap={1}
      px={2}
      borderBottom="1px solid"
      borderTop={hasBorder ? '1px solid' : 'none'}
      borderColor={border.default}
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
          color="brand.500"
          py={1}
          px={2}
          borderBottom="2px solid"
          borderBottomColor="brand.500"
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
