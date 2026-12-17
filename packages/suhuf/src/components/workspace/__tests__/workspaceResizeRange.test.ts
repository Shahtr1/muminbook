import { expect, it } from 'vitest';
import {
  workspaceGutter,
  workspacePaneMinHeight,
  workspacePaneMinWidth,
  workspaceResizeRange,
} from '../workspaceAppearance';

it('keeps the usual split range when both headers have room', () => {
  const { md } = workspacePaneMinWidth;
  expect(workspaceResizeRange(1600, md, md)).toEqual({ min: 15, max: 85 });
});

it('reserves the same space on both sides when a split narrows', () => {
  const { md } = workspacePaneMinWidth;
  expect(workspaceResizeRange(640, md, md)).toEqual({ min: 34, max: 66 });
  expect(workspaceResizeRange(420, md, md)).toEqual({ min: 50, max: 50 });
});

it('leaves both upper headers visible above the bottom pane in a short workspace', () => {
  const upper = workspacePaneMinHeight * 2 + workspaceGutter;
  expect(workspaceResizeRange(180, workspacePaneMinHeight, upper, 65)).toEqual({
    min: 25,
    max: 47,
  });
});
