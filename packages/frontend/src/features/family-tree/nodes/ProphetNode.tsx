import { Box, Flex, Grid } from '@chakra-ui/react';
import {
  CommonTextNode,
  TreeNode,
} from '@/features/family-tree/nodes/TreeNode';

export const ProphetNode = ({ data }) => {
  const isBig = data.ulul_azm;
  const lastProphet = data.uuid === 'muhammad';
  const width = lastProphet ? 120 : isBig ? 90 : 75;
  const height = lastProphet ? 60 : isBig ? 50 : 40;
  const artworkWidth = `${width / 2}px`;
  return (
    <TreeNode handles={data.handles}>
      <Grid
        borderRadius="sm"
        bg="node"
        color="white"
        w="max-content"
        maxW={`${width + 20}px`}
        minH={`${height}px`}
        templateColumns={`${artworkWidth} minmax(${artworkWidth}, 1fr)`}
      >
        <Flex bg="white" align="center">
          <Box w="full" h={`${height}px`} position="relative">
            <Box
              as="img"
              src={`/images/frames/${data.timeline}.png`}
              alt=""
              boxSize="100%"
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
        </Flex>
        <CommonTextNode data={data} onCard />
      </Grid>
    </TreeNode>
  );
};
