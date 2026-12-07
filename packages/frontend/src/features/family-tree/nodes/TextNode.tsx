import {
  CommonTextNode,
  TreeNode,
} from '@/features/family-tree/nodes/TreeNode';

export const TextNode = ({ data }) => {
  return (
    <TreeNode>
      <CommonTextNode data={data} />
    </TreeNode>
  );
};
