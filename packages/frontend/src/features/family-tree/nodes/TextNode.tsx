import {
  CommonTextNode,
  TreeNode,
} from '@/features/family-tree/nodes/TreeNode';

export const TextNode = ({ data }) => {
  return (
    <TreeNode handles={data.handles}>
      <CommonTextNode data={data} />
    </TreeNode>
  );
};
