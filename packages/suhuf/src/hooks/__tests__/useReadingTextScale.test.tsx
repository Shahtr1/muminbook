import { hadithCollectionIds, READING_TEXT_SCALE } from '@muminbook/core';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import type { SuhufReadingFileSettings } from '../../types';
import { readingFileKey } from '../../workspace/workspaceTabs';
import { useReadingTextScale } from '../useReadingTextScale';

let readingFiles: Record<string, SuhufReadingFileSettings>;

vi.mock('../../workspace/hooks/useSuhufWorkspaceContext', () => ({
  useSuhufWorkspaceContext: () => ({
    readingFiles,
    updateReadingFile: (
      source: string,
      edit: (settings: SuhufReadingFileSettings) => SuhufReadingFileSettings,
      area: 'main' | 'connections'
    ) => {
      const key = readingFileKey(source, area);
      const saved = readingFiles[key] ?? {};
      readingFiles[key] = { ...saved, ...edit(saved) };
    },
  }),
}));

vi.mock('@muminbook/web/reading/hooks/useBooks', () => ({
  useBooks: () => ({ books: [] }),
}));

vi.mock('../useQuranReadingPreferences', () => ({
  useQuranReadingPreferences: () => ({
    readingTextScale: { ar: 120, en: 110 },
    connectionTextScale: { en: 90 },
  }),
}));

const sources = ['indopak', 'sahih', 'ibn-kathir', ...hadithCollectionIds];

beforeEach(() => {
  readingFiles = {};
});

it.each(sources)(
  'saves the text size of %s independently in each reading area',
  (source) => {
    const { result, rerender } = renderHook(() => ({
      main: useReadingTextScale(source),
      connections: useReadingTextScale(source, 'connections'),
    }));
    const initial = result.current.main.textScale;
    const connectionsInitial = result.current.connections.textScale;
    expect(initial).toBe(source === 'indopak' ? 120 : 110);
    expect(connectionsInitial).toBe(source === 'indopak' ? 100 : 90);
    act(() => {
      result.current.main.onTextScaleChange?.(10);
      result.current.main.onTextScaleChange?.(10);
    });
    rerender();
    expect(result.current.main.textScale).toBe(initial + 20);
    expect(result.current.connections.textScale).toBe(connectionsInitial);
    expect(readingFiles).toEqual({
      [readingFileKey(source)]: { textScale: initial + 20 },
    });
    act(() => result.current.connections.onTextScaleChange?.(-1000));
    rerender();
    expect(result.current.main.textScale).toBe(initial + 20);
    expect(result.current.connections.textScale).toBe(READING_TEXT_SCALE.min);
    expect(readingFiles[readingFileKey(source, 'connections')]).toEqual({
      textScale: READING_TEXT_SCALE.min,
    });
  }
);

it('keeps a saved book size and its other settings while resizing another book', () => {
  readingFiles[readingFileKey('ibn-kathir')] = {
    textScale: 130,
    sidebar: 'comments',
  };
  const { result, rerender } = renderHook(() => ({
    bukhari: useReadingTextScale('sahih-bukhari'),
    tafsir: useReadingTextScale('ibn-kathir'),
  }));
  act(() => result.current.bukhari.onTextScaleChange?.(1000));
  rerender();
  expect(result.current.bukhari.textScale).toBe(READING_TEXT_SCALE.max);
  expect(result.current.tafsir.textScale).toBe(130);
  expect(readingFiles[readingFileKey('ibn-kathir')]).toEqual({
    textScale: 130,
    sidebar: 'comments',
  });
});
