import { READING_TEXT_SCALE } from '@muminbook/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  getQuranReadingPreferences,
  saveQuranReadingPreferences,
  type QuranReadingPreferences,
} from '../../suhuf.service';
import {
  useQuranReadingPreferences,
  useReadingTextScale,
} from '../useQuranReadingPreferences';

const toastError = vi.hoisted(() => vi.fn());
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ error: toastError }),
}));
vi.mock('../../suhuf.service', () => ({
  getQuranReadingPreferences: vi.fn(),
  saveQuranReadingPreferences: vi.fn(),
}));
vi.mock('@muminbook/web/reading/hooks/useBooks', () => ({
  useBooks: () => ({
    books: [{ uuid: 'arabic-commentary', sourceMetadata: { language: 'ar' } }],
  }),
}));

const preferencesKey = ['suhuf', 'quran-reading-preferences'];

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(
    ['quran-recitation-catalog'],
    [
      { id: '2', name: 'Abdul Basit' },
      { id: '7', name: 'Alafasy' },
    ]
  );
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getQuranReadingPreferences).mockResolvedValue({});
});

it('shares a pending update with the same reading area and language while persisting separate settings', async () => {
  const { client, wrapper } = setup();
  const initial = {
    readingTextScale: { ar: 120, en: 110 },
    connectionTextScale: { ar: 90 },
    recordingSetId: '2',
  };
  client.setQueryData(preferencesKey, initial);
  const firstSave = Promise.withResolvers<QuranReadingPreferences>();
  const afterMain = { ...initial, readingTextScale: { ar: 120, en: 120 } };
  vi.mocked(saveQuranReadingPreferences)
    .mockReturnValueOnce(firstSave.promise)
    .mockResolvedValueOnce({
      ...afterMain,
      connectionTextScale: { ar: 90, en: 80 },
    });
  const { result } = renderHook(
    () => ({
      main: useReadingTextScale('sahih'),
      secondPane: useReadingTextScale('ibn-kathir'),
      connection: useReadingTextScale('sahih', { area: 'connections' }),
      arabicConnection: useReadingTextScale('arabic-commentary', {
        area: 'connections',
      }),
      preferences: useQuranReadingPreferences(),
    }),
    { wrapper }
  );
  expect(result.current.preferences.recordingSet?.name).toBe('Abdul Basit');
  expect(result.current.connection.textScale).toBe(READING_TEXT_SCALE.default);
  act(() => result.current.main.onTextScaleChange?.(10));
  await waitFor(() => expect(result.current.secondPane.textScale).toBe(120));
  expect(result.current.connection.textScale).toBe(100);
  act(() => result.current.connection.onTextScaleChange?.(-20));
  await waitFor(() => expect(result.current.connection.textScale).toBe(80));
  expect(result.current.main.textScale).toBe(120);
  expect(result.current.arabicConnection.textScale).toBe(90);
  expect(saveQuranReadingPreferences).toHaveBeenCalledExactlyOnceWith(
    { readingTextScale: { en: 120 } },
    expect.anything()
  );
  firstSave.resolve(afterMain);
  await waitFor(() => expect(client.isMutating()).toBe(0));
  expect(saveQuranReadingPreferences).toHaveBeenLastCalledWith(
    { connectionTextScale: { en: 80 } },
    expect.anything()
  );
  expect(result.current.preferences.connectionTextScale).toEqual({
    ar: 90,
    en: 80,
  });
});

it('loads saved preferences before editing and restores the legacy main-pane size after a failed save', async () => {
  const { wrapper } = setup();
  const loading = Promise.withResolvers<QuranReadingPreferences>();
  const error = new Error('Unable to save');
  vi.mocked(getQuranReadingPreferences).mockReturnValueOnce(loading.promise);
  vi.mocked(saveQuranReadingPreferences)
    .mockRejectedValueOnce(error)
    .mockResolvedValueOnce({
      readingTextScale: { ar: READING_TEXT_SCALE.max },
    });
  const { result } = renderHook(
    () => useReadingTextScale('indopak', { legacyScale: 110 }),
    { wrapper }
  );
  expect(result.current.onTextScaleChange).toBeUndefined();
  loading.resolve({});
  await waitFor(() => expect(result.current.onTextScaleChange).toBeDefined());
  expect(result.current.textScale).toBe(110);
  act(() => result.current.onTextScaleChange?.(200));
  await waitFor(() => expect(toastError).toHaveBeenCalledWith(error));
  await waitFor(() => expect(result.current.textScale).toBe(110));
  act(() => result.current.onTextScaleChange?.(200));
  await waitFor(() =>
    expect(result.current.textScale).toBe(READING_TEXT_SCALE.max)
  );
  expect(saveQuranReadingPreferences).toHaveBeenCalledTimes(2);
});
