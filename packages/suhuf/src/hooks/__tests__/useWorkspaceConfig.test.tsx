import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useWorkspaceConfig } from '../useWorkspaceConfig';

const { mutate } = vi.hoisted(() => ({ mutate: vi.fn() }));
vi.mock('../useUpdateSuhufConfig', () => ({
  useUpdateSuhufConfig: () => ({ mutate }),
}));

beforeEach(() => {
  vi.useFakeTimers();
  mutate.mockClear();
});
afterEach(() => vi.useRealTimers());

it('saves both panes together after inactivity and exposes their positions immediately', () => {
  const { result } = renderHook(() => useWorkspaceConfig('workspace'));
  const left = { id: 'line-9', offset: 0 };
  const right = { id: 'line-14', offset: 5 };
  act(() => {
    result.current.recordPosition('left', { id: 'line-2', offset: 0 });
    result.current.recordPosition('left', left);
    result.current.recordPosition('right', right);
    vi.advanceTimersByTime(299);
  });
  expect(result.current.getLocalPosition('left')).toEqual(left);
  expect(mutate).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1));
  expect(mutate).toHaveBeenCalledExactlyOnceWith({
    positions: { left, right },
  });
});

it('sends pending positions with a layout edit and flushes new positions on unmount', () => {
  const { result, unmount } = renderHook(() => useWorkspaceConfig('workspace'));
  const position = { id: 'line-9', offset: 4 };
  act(() => {
    result.current.recordPosition('left', position);
    result.current.saveConfig({ layout: { isSplit: true } });
    result.current.recordPosition('right', position);
  });
  expect(mutate).toHaveBeenCalledExactlyOnceWith({
    layout: { isSplit: true },
    positions: { left: position },
  });
  unmount();
  expect(mutate).toHaveBeenLastCalledWith({ positions: { right: position } });
  act(() => vi.runAllTimers());
  expect(mutate).toHaveBeenCalledTimes(2);
});
