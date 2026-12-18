import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import {
  createAyahSelectionStore,
  SuhufRecitationContext,
  usePendingSuhufAyah,
} from '../SuhufRecitationContext';

it('shows the latest pending selection in both playback surfaces and ignores superseded requests', () => {
  const selectionStore = createAyahSelectionStore();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SuhufRecitationContext.Provider value={{ widget: null, selectionStore }}>
      {children}
    </SuhufRecitationContext.Provider>
  );
  const rail = renderHook(usePendingSuhufAyah, { wrapper });
  const max = renderHook(usePendingSuhufAyah, { wrapper });
  const listener = vi.fn();
  const unsubscribe = selectionStore.subscribe(listener);
  const first = { surah: 1, ayah: 2 };
  const next = { surah: 2, ayah: 3 };
  act(() => {
    const older = selectionStore.begin(first, true);
    expect(older.isCurrent()).toBe(true);
    selectionStore.begin(next, true);
    expect(older.isCurrent()).toBe(false);
    older.finish();
  });
  expect(rail.result.current).toEqual(next);
  expect(max.result.current).toEqual(next);

  act(() => {
    const cached = selectionStore.begin(first, false);
    cached.finish();
  });
  expect(rail.result.current).toBeUndefined();
  expect(max.result.current).toBeUndefined();
  expect(listener).toHaveBeenCalledTimes(3);

  unsubscribe();
  act(() => {
    const selected = selectionStore.begin(next, true);
    selected.finish();
  });
  expect(listener).toHaveBeenCalledTimes(3);
});

it('supports previews without recitation playback', () => {
  const { result } = renderHook(usePendingSuhufAyah);
  expect(result.current).toBeUndefined();
});
