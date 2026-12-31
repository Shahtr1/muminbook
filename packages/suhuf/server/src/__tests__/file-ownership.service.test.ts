import { expect, it } from 'vitest';
import { workspaceFileIds } from '../services/file-ownership.service.js';
import Direction from '../direction.js';
import FileType from '../fileType.js';

const panel = (source: string, direction = Direction.Left) => ({
  direction,
  active: direction === Direction.Left,
  fileType: FileType.User,
  source,
  tabs: [{ id: `file:${source}`, source, fileType: FileType.User }],
});

it('claims all file tabs, including inactive panes, without counting the active projection twice', () => {
  expect(
    workspaceFileIds({
      panels: [panel('file-a'), panel('file-b', Direction.Right)],
    })
  ).toEqual(['file-a', 'file-b']);
});

it('does not claim books or a saved cursor for a closed file', () => {
  expect(
    workspaceFileIds({
      panels: [
        {
          direction: Direction.Left,
          active: true,
          fileType: FileType.Reading,
          source: 'sahih',
          tabs: [
            { id: 'book:sahih', fileType: FileType.Reading, source: 'sahih' },
          ],
        },
      ],
      positions: { saved: { id: 'file-a', offset: 1 } },
    })
  ).toEqual([]);
});

it('rejects the same file in both panes even with different tab IDs or ID casing', () => {
  expect(() =>
    workspaceFileIds({ panels: [panel('ABC'), panel('abc', Direction.Right)] })
  ).toThrow('A file can only appear once');
});

it('releases ownership when every file tab is closed', () => {
  expect(
    workspaceFileIds({
      panels: [{ ...panel('file-a'), fileType: FileType.None, tabs: [] }],
    })
  ).toEqual([]);
});
