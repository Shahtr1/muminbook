import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useWorkspacePosition } from '../useWorkspacePosition';
import { positionKey } from '../../workspace/workspacePositionKey';

const { recordPosition, getLocalPosition, positions } = vi.hoisted(() => ({
  recordPosition: vi.fn(),
  getLocalPosition: vi.fn(),
  positions: {} as Record<string, { id: string; offset: number }>,
}));
vi.mock('../../workspace/hooks/useSuhufWorkspaceContext', () => ({
  useSuhufWorkspaceContext: () => ({
    suhuf: { config: { positions } },
    recordPosition,
    getLocalPosition,
  }),
}));

beforeEach(() => {
  vi.resetAllMocks();
  for (const key of Object.keys(positions)) delete positions[key];
});

it('restores a file position in either pane and keeps divisions independent', () => {
  const identity = ['reading', 'sahih', 'surah', 2];
  const left = renderHook(() => useWorkspacePosition(identity));
  const right = renderHook(() => useWorkspacePosition(identity));
  const next = { id: 'verse-1', offset: 0 };
  act(() => left.result.current.savePosition(next));
  const key = recordPosition.mock.calls[0][0];
  expect(key).toMatch(/^[a-f0-9]+$/);
  positions[key] = next;
  left.rerender();
  right.rerender();
  expect(left.result.current.position).toEqual(next);
  expect(right.result.current.position).toEqual(next);
  expect(
    renderHook(() => useWorkspacePosition([...identity.slice(0, -1), 3])).result
      .current.position
  ).toBeUndefined();
});

it('prefers a buffered position to the stored position for the same file', () => {
  const identity = ['file', 'notes'];
  positions[positionKey(identity)] = { id: '7', offset: 2 };
  const current = renderHook(() => useWorkspacePosition(identity));
  expect(current.result.current.position).toEqual({ id: '7', offset: 2 });
  getLocalPosition.mockReturnValue({ id: '9', offset: 0 });
  current.rerender();
  expect(current.result.current.position).toEqual({ id: '9', offset: 0 });
});

it('ignores old pane-specific reading positions', () => {
  const identity = ['reading', 'indopak', 'surah', 2];
  const saved = { id: '9', offset: 12 };
  positions[positionKey(['left', ...identity])] = saved;
  const moved = renderHook(() => useWorkspacePosition(identity));
  expect(moved.result.current.position).toBeUndefined();
});
