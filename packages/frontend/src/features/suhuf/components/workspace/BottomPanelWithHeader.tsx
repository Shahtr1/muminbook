import { Flex } from '@chakra-ui/react';
import { BottomPanelHeader } from '@/features/suhuf/components/workspace/BottomPanelHeader';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';

export const BottomPanelWithHeader = ({ readings }) => {
  const { surface } = useSemanticColors();
  const bgColor = surface.base;
  return (
    <Flex h="100%" minH={0} w="100%" bg={bgColor} flexDir="column">
      <BottomPanelHeader readings={readings} />

      <Flex
        className={suhufScrollbarClassName}
        flex={1}
        minH={0}
        overflowY="auto"
        w="100%"
        direction="column"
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
