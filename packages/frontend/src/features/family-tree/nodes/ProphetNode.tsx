import { Grid, chakra } from '@chakra-ui/react';
import type { Node, NodeProps } from '@xyflow/react';
import type { createFamilyTree } from '../createFamilyTree';
import {
  CommonTextNode,
  TreeNode,
} from '@/features/family-tree/nodes/TreeNode';
import { ProphetFrame, ProphetFrameTooltip } from './ProphetFrame';
import {
  muhammadCard,
  prophetFrameColor,
  prophetFrames,
} from '../prophetFrames';

export const ProphetNode = ({
  data,
}: NodeProps<Node<ReturnType<typeof createFamilyTree>[number]['data']>>) => {
  const tone = prophetFrameColor(data.uuid);
  const { width, height } =
    data.uuid === 'muhammad' ? muhammadCard : prophetFrames[tone];
  return (
    <TreeNode handles={data.handles}>
      <Grid
        data-prophet-card={tone}
        data-featured-prophet={data.uuid === 'muhammad' || undefined}
        position="relative"
        bg="green.800"
        bgGradient="to-br"
        gradientFrom="green.800"
        gradientTo="green.900"
        boxShadow="0 1px 3px rgba(0, 24, 17, 0.24)"
        color="white"
        w={`${width}px`}
        minH={`${height}px`}
        templateColumns={`${height}px minmax(0, 1fr)`}
      >
        <ProphetFrame tone={tone} uuid={data.uuid} />
        <CommonTextNode data={data} onCard />
        {data.openProphet && (
          <ProphetFrameTooltip tone={tone}>
            <chakra.button
              type="button"
              position="absolute"
              inset="0"
              cursor="pointer"
              aria-haspopup="dialog"
              aria-label={`About ${data.islamicName || data.arabicName || data.uuid}`}
              _focusVisible={{
                outline: '2px solid',
                outlineColor: 'green.300',
              }}
              onClick={(event) => {
                event.stopPropagation();
                data.openProphet?.(data.uuid, event.currentTarget);
              }}
            />
          </ProphetFrameTooltip>
        )}
      </Grid>
    </TreeNode>
  );
};
