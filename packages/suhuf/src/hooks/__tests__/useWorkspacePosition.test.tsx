import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useWorkspacePosition } from '../useWorkspacePosition';

const { updatePositions, suhuf } = vi.hoisted(() => ({
  updatePositions: vi.fn(),
  suhuf: {
    config: { positions: {} as Record<string, { id: string; offset: number }> },
  },
}));

vi.mock('../../SuhufWorkspaceContext', () => ({
  useSuhufWorkspaceContext: () => ({ suhuf, updatePositions }),
}));

describe('workspace scroll positions', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    updatePositions.mockClear();
    suhuf.config.positions = {};
  });

  afterEach(() => vi.useRealTimers());

  it('debounces updates, saves zero, and restores positions only for the matching pane and division', () => {
    const identity = ['left', 'reading', 'sahih', 'surah', 2];
    const left = renderHook(() => useWorkspacePosition(identity));
    const right = renderHook(() =>
      useWorkspacePosition(['right', ...identity.slice(1)])
    );
    act(() => {
      left.result.current.savePosition({ id: 'verse-20', offset: 12 });
      left.result.current.savePosition({ id: 'verse-1', offset: 0 });
      vi.advanceTimersByTime(299);
    });
    expect(updatePositions).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(updatePositions).toHaveBeenCalledTimes(1);
    suhuf.config.positions = updatePositions.mock.calls[0][0];
    left.rerender();
    right.rerender();
    expect(left.result.current.position).toEqual({ id: 'verse-1', offset: 0 });
    expect(right.result.current.position).toBeUndefined();
    expect(
      renderHook(() => useWorkspacePosition([...identity.slice(0, -1), 3]))
        .result.current.position
    ).toBeUndefined();
  });

  it('flushes a pending update when switching tabs before the debounce expires', () => {
    const { result, unmount } = renderHook(() =>
      useWorkspacePosition(['file', 'notes'])
    );
    const position = { id: '85', word: 1, offset: 2 };
    act(() => result.current.savePosition(position));
    unmount();
    expect(updatePositions).toHaveBeenCalledTimes(1);
    expect(Object.values(updatePositions.mock.calls[0][0])).toEqual([position]);
    act(() => vi.runAllTimers());
    expect(updatePositions).toHaveBeenCalledTimes(1);
  });
});
