import { expect, it } from 'vitest';
import { createFamilyTree } from '../createFamilyTree';
import { createFamilyTreeEdges } from '../createFamilyTreeEdges';

function node(
  id: string,
  x: number,
  y: number,
  parents: string[] = [],
  lineages: string[] = []
) {
  const [value] = createFamilyTree([{ _id: id, uuid: id, parents, lineages }]);
  return { ...value, position: { x, y } };
}

it('keeps distinct parents, ignores missing parents and duplicates, and preserves lineage styles', () => {
  const upper = node('upper', 0, 0);
  const lower = node('lower', 0, 100);
  const child = node(
    'child',
    0,
    40,
    ['upper', 'missing', 'lower', 'upper'],
    ['direct', 'direct', 'indirect', 'direct']
  );
  const nodes = [upper, lower, child];
  expect(createFamilyTreeEdges(nodes)).toEqual([
    expect.objectContaining({
      source: 'upper',
      target: 'child',
      sourceHandle: 'bottom',
      targetHandle: 'top',
      style: expect.objectContaining({ strokeDasharray: undefined }),
    }),
    expect.objectContaining({
      source: 'lower',
      target: 'child',
      sourceHandle: 'top',
      targetHandle: 'bottom',
      style: expect.objectContaining({
        strokeDasharray: '0.1 5.5',
        strokeLinecap: 'round',
      }),
    }),
  ]);
  createFamilyTreeEdges(nodes);
  expect(child.data.handles).toEqual([
    { id: 'top', type: 'target' },
    { id: 'bottom', type: 'target' },
  ]);
});

it('shares a vertical branch only for siblings with the same lineage style', () => {
  const ancestor = node('ancestor', 0, 10);
  const first = node('first', 10, 50, ['ancestor'], ['direct']);
  const second = node('second', 20, 90, ['ancestor'], ['direct']);
  const indirect = node('indirect', 30, 40, ['ancestor'], ['indirect']);
  expect(
    createFamilyTreeEdges([ancestor, first, second, indirect]).map(
      ({ target, data }) => [target, data?.branchY]
    )
  ).toEqual([
    ['first', 30],
    ['second', 30],
    ['indirect', undefined],
  ]);
  expect(ancestor.data.handles).toEqual([{ id: 'bottom', type: 'source' }]);
});

it.each([
  [10, ['right', 'left']],
  [-10, ['left', 'right']],
  [0, ['top', 'top']],
] as const)(
  'connects same-row cards at x=%i using the correct handles',
  (x, handles) => {
    const [edge] = createFamilyTreeEdges([
      node('parent', 0, 0),
      node('child', x, 0, ['parent']),
    ]);
    expect([edge.sourceHandle, edge.targetHandle]).toEqual(handles);
  }
);

it('preserves the dedicated side routing for the Ali and Fatimah connection', () => {
  const [edge] = createFamilyTreeEdges([
    node('ali', 0, 0),
    node('fatimah', 10, 20, ['ali']),
  ]);
  expect(edge).toMatchObject({
    sourceHandle: 'right',
    targetHandle: 'left',
    data: { branchX: 8 },
  });
});
