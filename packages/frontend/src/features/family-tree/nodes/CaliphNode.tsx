import { Box, Flex, useToken } from '@chakra-ui/react';
import { useColorModeValue } from '@muminbook/web/ui/theme/ColorMode';
import {
  CommonTextNode,
  TreeNode,
} from '@/features/family-tree/nodes/TreeNode';
import type {
  FamilyTreeHandle,
  FamilyTreeMember,
} from '@/features/family-tree/types';

export function CaliphMedallion({ uuid }: { uuid: string }) {
  const rim = useColorModeValue('yellow.500', 'yellow.300');
  const goldTone = useColorModeValue('yellow.300', 'yellow.200');
  const [highlight, gold] = useToken('colors', ['yellow.100', goldTone]);
  return (
    <Flex
      aria-hidden="true"
      boxSize="14"
      align="center"
      justify="center"
      rounded="full"
      border="1px solid"
      borderColor={rim}
      bgGradient="to-br"
      gradientFrom="green.700"
      gradientVia="green.800"
      gradientTo="green.900"
      css={{
        boxShadow:
          'inset 0 1px 0 rgb(255 255 255 / 24%), var(--chakra-shadows-sm)',
      }}
    >
      <Box
        data-caliph-calligraphy={uuid}
        boxSize="10"
        bgImage={`linear-gradient(180deg, ${highlight}, ${gold})`}
        maskImage={`url("/images/prophets_and_caliphs/svgs/${uuid}.svg")`}
        maskSize="contain"
        maskRepeat="no-repeat"
        maskPosition="center"
      />
    </Flex>
  );
}

export function CaliphNode({
  data,
}: {
  data: Pick<
    FamilyTreeMember,
    'uuid' | 'biblicalName' | 'islamicName' | 'arabicName'
  > & { handles: FamilyTreeHandle[] };
}) {
  return (
    <TreeNode handles={data.handles}>
      <Flex flexDirection="column">
        <CaliphMedallion uuid={data.uuid} />
        <CommonTextNode data={data} />
      </Flex>
    </TreeNode>
  );
}
