import { Flex } from '@chakra-ui/react';
import { BottomPanelHeader } from './BottomPanelHeader';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';

export const BottomPanelWithHeader = ({ open }: { open: boolean }) => {
  const { surface } = useSemanticColors();
  const bgColor = surface.base;
  return (
    <Flex flex={1} minH={0} w="100%" bg={bgColor} flexDir="column">
      <BottomPanelHeader hasBorder={!open} />

      <Flex
        className={suhufScrollbarClassName}
        flex={1}
        minH={0}
        overflowY="auto"
        w="100%"
        direction="column"
        display={open ? 'flex' : 'none'}
      >
        {Array(20)
          .fill(null)
          .map((_, i) => (
            <Flex key={i}>Line {i + 1}</Flex>
          ))}
      </Flex>
    </Flex>
  );
};
