import colors from '@muminbook/web/ui/theme/colors';
import type { createFamilyTree } from './createFamilyTree';
import type { FamilyTreeLine } from './FamilyTreeEdge';
import type { FamilyTreeHandle } from './types';

type LayoutNode = ReturnType<typeof createFamilyTree>[number];
type Sides = [FamilyTreeHandle['id'], FamilyTreeHandle['id']];

// Use the side of the card for secondary links so each parent remains distinct.
const sideConnections: Partial<Record<string, Sides>> = {
  'musa:safurah': ['right', 'left'],
  'muhammad:aisha': ['right', 'bottom'],
  'muhammad:hafsa': ['right', 'bottom'],
  'muhammad:khadijah': ['right', 'left'],
  'ali:fatimah': ['right', 'left'],
  'uthman:ruqayyah': ['left', 'right'],
  'uthman:ummkulthum': ['left', 'right'],
};

function familyTreeEdgeSides(parent: LayoutNode, node: LayoutNode): Sides {
  const sides = sideConnections[`${parent.data.uuid}:${node.data.uuid}`];
  if (sides) return sides;
  if (parent.position.y < node.position.y) return ['bottom', 'top'];
  if (parent.position.y > node.position.y) return ['top', 'bottom'];
  if (parent.position.x < node.position.x) return ['right', 'left'];
  if (parent.position.x > node.position.x) return ['left', 'right'];
  return ['top', 'top'];
}

function addHandle(
  node: LayoutNode,
  id: FamilyTreeHandle['id'],
  type: FamilyTreeHandle['type']
) {
  const handles = node.data.handles;
  if (!handles.some((handle) => handle.id === id && handle.type === type))
    handles.push({ id, type });
}

export function createFamilyTreeEdges(nodes: LayoutNode[]): FamilyTreeLine[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const branches = new Map<string, { distance: number; count: number }>();
  const connections = nodes.flatMap((node) =>
    [...new Set(node.parents)].flatMap((parentId) => {
      const parent = byId.get(parentId);
      if (!parent) return [];
      const [sourceHandle, targetHandle] = familyTreeEdgeSides(parent, node);
      const index = node.parents?.indexOf(parentId) ?? -1;
      const indirect = node.data.lineages[index] === 'indirect';
      const branchKey = `${parentId}:${sourceHandle}:${indirect}`;
      const distance = Math.abs(parent.position.y - node.position.y);
      const previous = branches.get(branchKey);
      branches.set(branchKey, {
        distance: Math.min(previous?.distance ?? distance, distance),
        count: (previous?.count ?? 0) + 1,
      });
      return [
        { parent, node, sourceHandle, targetHandle, indirect, branchKey },
      ];
    })
  );

  return connections.map(
    ({ parent, node, sourceHandle, targetHandle, indirect, branchKey }) => {
      addHandle(parent, sourceHandle, 'source');
      addHandle(node, targetHandle, 'target');
      const branch = branches.get(branchKey);
      const vertical = sourceHandle === 'top' || sourceHandle === 'bottom';
      const branchY =
        vertical && branch && branch.count > 1
          ? parent.position.y +
            ((sourceHandle === 'bottom' ? 1 : -1) * branch.distance) / 2
          : undefined;
      return {
        id: `e${parent.id}-${node.id}`,
        source: parent.id,
        sourceHandle,
        target: node.id,
        targetHandle,
        type: 'lineage',
        data: {
          branchY,
          branchX:
            parent.data.uuid === 'ali' && node.data.uuid === 'fatimah'
              ? 8
              : undefined,
        },
        style: {
          stroke: colors.node,
          strokeWidth: indirect ? 2.2 : 1.5,
          strokeDasharray: indirect ? '0.1 5.5' : undefined,
          strokeLinecap: indirect ? 'round' : undefined,
        },
      };
    }
  );
}
