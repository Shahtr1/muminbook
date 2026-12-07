import { Flex } from '@chakra-ui/react';
import { BottomPanelHeader } from '@/features/suhuf/components/workspace/BottomPanelHeader';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const BottomPanelWithHeader = ({ readings }) => {
  const { surface } = useSemanticColors();
  const bgColor = surface.base;
  return (
    <Flex h="100%" w="100%" bg={bgColor} flexDir="column">
      <BottomPanelHeader readings={readings} />

      <Flex flex={1} overflowY="auto" w="100%" direction="column">
        {Array(20)
          .fill(null)
          .map((_, i) => (
            <Flex key={i}>Line {i + 1}</Flex>
          ))}
      </Flex>
    </Flex>
  );
};
