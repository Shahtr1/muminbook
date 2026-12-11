import { Box, Flex } from '@chakra-ui/react';
import { gradients } from '@muminbook/web/ui/theme/colors';
import {
  CommonTextNode,
  TreeNode,
} from '@/features/family-tree/nodes/TreeNode';

export const CaliphNode = ({ data }) => {
  return (
    <TreeNode>
      <Flex flexDirection="column">
        <Flex
          borderRadius="500px"
          border="2px solid #a9a517"
          p="3px"
          w={14}
          h={14}
          position="relative"
          overflow="hidden"
          justifyContent="center"
          bgImage={gradients.caliph}
        >
          <Box
            position="absolute"
            top="0"
            left="0"
            w="100%"
            h="100%"
            opacity="0.2"
            borderRadius="full"
            pointerEvents="none"
            bgImage={gradients.caliphHighlight}
          />

          <Box
            height="100%"
            width="80%"
            bgImage={`url("/images/prophets_and_caliphs/pngs/${data.uuid}.png")`}
            bgSize="contain"
            bgRepeat="no-repeat"
            backgroundPosition="center"
            borderRadius="full"
          />
        </Flex>
        <CommonTextNode data={data} />
      </Flex>
    </TreeNode>
  );
};
