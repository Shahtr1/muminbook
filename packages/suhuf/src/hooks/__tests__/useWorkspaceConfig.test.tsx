import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useWorkspaceConfig } from '../useWorkspaceConfig';

const { mutate } = vi.hoisted(() => ({ mutate: vi.fn() }));
vi.mock('../useUpdateSuhufConfig', () => ({
  useUpdateSuhufConfig: () => ({ mutate }),
}));

beforeEach(() => mutate.mockClear());

it('coalesces rapid recitation selections and flushes the last one when the workspace closes', () => {
  vi.useFakeTimers();
  try {
    const { result, unmount } = renderHook(() =>
      useWorkspaceConfig('workspace')
    );
    act(() => {
      result.current.recordRecitationAyah(42);
      result.current.recordRecitationAyah(43);
    });
    expect(result.current.getPendingRecitationAyah()).toBe(43);
    expect(mutate).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(250));
    expect(mutate).toHaveBeenCalledExactlyOnceWith({ recitationAyah: 43 });
    act(() => result.current.recordRecitationAyah(44));
    unmount();
    expect(mutate).toHaveBeenLastCalledWith({ recitationAyah: 44 });
    act(() => vi.advanceTimersByTime(500));
    expect(mutate).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});

it('keeps scrolling positions in memory without saving until explicitly flushed', () => {
  const { result } = renderHook(() => useWorkspaceConfig('workspace'));
  const left = { id: 'line-9', offset: 0 };
  const right = { id: 'line-14', offset: 5 };
  act(() => {
    result.current.recordPosition('left', { id: 'line-2', offset: 0 });
    result.current.recordPosition('left', left);
    result.current.recordPosition('right', right);
  });
  expect(result.current.getLocalPosition('left')).toEqual(left);
  expect(mutate).not.toHaveBeenCalled();
  act(() => result.current.savePositions(['left']));
  expect(mutate).toHaveBeenCalledOnce();
  expect(mutate.mock.calls[0][0]).toEqual({ positions: { left } });
  expect(result.current.getLocalPosition('right')).toEqual(right);
});

it('does not include in-memory positions in unrelated config updates and flushes on unmount', () => {
  const { result, unmount } = renderHook(() => useWorkspaceConfig('workspace'));
  const position = { id: 'line-9', offset: 4 };
  act(() => {
    result.current.recordPosition('left', position);
    result.current.saveConfig({ layout: { isSplit: true } });
  });
  expect(mutate).toHaveBeenCalledExactlyOnceWith({
    layout: { isSplit: true },
  });
  unmount();
  expect(mutate.mock.calls[1][0]).toEqual({ positions: { left: position } });
  expect(mutate).toHaveBeenCalledTimes(2);
});
