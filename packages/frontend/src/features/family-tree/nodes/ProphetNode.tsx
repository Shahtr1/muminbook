import { Box, Grid, chakra } from '@chakra-ui/react';
import type { Node, NodeProps } from '@xyflow/react';
import type { createFamilyTree } from '../createFamilyTree';
import {
  CommonTextNode,
  TreeNode,
} from '@/features/family-tree/nodes/TreeNode';

export const ProphetNode = ({
  data,
}: NodeProps<Node<ReturnType<typeof createFamilyTree>[number]['data']>>) => {
  const isBig = data.ulul_azm;
  const lastProphet = data.uuid === 'muhammad';
  const width = lastProphet ? 120 : isBig ? 90 : 75;
  const height = lastProphet ? 60 : isBig ? 50 : 40;
  const artworkWidth = `${width / 2}px`;
  return (
    <TreeNode handles={data.handles}>
      <Grid
        position="relative"
        borderRadius="sm"
        bg="node"
        color="white"
        w="max-content"
        maxW={`${width + 20}px`}
        minH={`${height}px`}
        templateColumns={`${artworkWidth} minmax(${artworkWidth}, 1fr)`}
      >
        <Box
          position="relative"
          bg="white"
          borderStartRadius="inherit"
          overflow="hidden"
        >
          <chakra.img
            src={`/images/frames/${data.timeline}.png`}
            alt=""
            position="absolute"
            inset="0"
            boxSize="100%"
            objectFit="fill"
          />
          <Box
            w="65%"
            h="70%"
            top="50%"
            left="50%"
            transform="translate(-50%, -50%)"
            bgImage={`url("/images/prophets_and_caliphs/pngs/${data.uuid}.png")`}
            bgSize="contain"
            bgRepeat="no-repeat"
            backgroundPosition="center"
            position="absolute"
          />
        </Box>
        <CommonTextNode data={data} onCard />
        {data.openProphet && (
          <chakra.button
            type="button"
            position="absolute"
            inset="0"
            borderRadius="inherit"
            cursor="pointer"
            aria-haspopup="dialog"
            aria-label={`About ${data.islamicName || data.arabicName || data.uuid}`}
            _focusVisible={{ outline: '2px solid', outlineColor: 'green.300' }}
            onClick={(event) => {
              event.stopPropagation();
              data.openProphet?.(data.uuid, event.currentTarget);
            }}
          />
        )}
      </Grid>
    </TreeNode>
  );
};
