import type { HadithEntry } from '@muminbook/core';
import API from '@muminbook/web/transport';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { useHadithNavigation } from '../useHadithNavigation';

vi.mock('@muminbook/web/transport', () => ({ default: { get: vi.fn() } }));
beforeEach(() => {
  vi.mocked(API.get).mockReset();
});

function hadith(
  id: number,
  sourceEntries?: HadithEntry['sourceEntries']
): HadithEntry {
  return {
    id,
    ar: {
      title: String(id),
      text: 'Fixture passage',
      grade: '',
      attribution: '',
      explanation: '',
      lessons: [],
    },
    englishStatus: 'unavailable',
    grade: 'sahih',
    topics: [],
    reference: String(id),
    collections: [{ source: 'sahih-bukhari', number: String(id) }],
    editions: { ar: 'fixture' },
    sourceEntries,
  };
}

it('turns from a restored source entry to the next distinct hadith across pages', async () => {
  const grouped = [{ id: 1 }, { id: 2 }];
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const get = vi.mocked(API.get);
  get.mockImplementation(async (url) => {
    if (url.endsWith('/2')) return hadith(2, grouped);
    if (url.includes('&after=1')) {
      return { items: [hadith(2, grouped), hadith(3)], next: null };
    }
    return { items: [hadith(1, grouped)], next: 1, nextReference: '1' };
  });
  const onChoose = vi.fn();
  const { result } = renderHook(
    () =>
      useHadithNavigation({
        source: 'sahih-bukhari',
        position: { id: 'hadith-ar-2', uuid: 2, offset: 0 },
        onChoose,
      }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      ),
    }
  );

  await waitFor(() => {
    expect(result.current.entry?.id).toBe(2);
    expect(result.current.items.map(({ id }) => id)).toEqual([1]);
  });
  await act(() => result.current.turn('next'));

  expect(result.current.entry?.id).toBe(3);
  expect(result.current.items.map(({ id }) => id)).toEqual([1, 3]);
  expect(onChoose).toHaveBeenCalledTimes(1);
  expect(get).toHaveBeenCalledWith(
    '/books/hadith/sahih-bukhari?order=number&includeSourceEntries=true&after=1&afterRef=1',
    expect.anything()
  );
});

it('loads only the linked entry in Connections, then retries that entry after a failure', async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const get = vi.mocked(API.get);
  get
    .mockRejectedValueOnce(new Error('Temporary failure'))
    .mockResolvedValueOnce(hadith(12));
  const { result } = renderHook(
    () =>
      useHadithNavigation({
        source: 'sahih-bukhari',
        position: { id: 'hadith-ar-12', uuid: 12, offset: 90 },
        showNavigation: false,
        onChoose: vi.fn(),
      }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    }
  );

  await waitFor(() => expect(result.current.failed).toBe(true));
  await act(() => result.current.retry());
  await waitFor(() => expect(result.current.entry?.id).toBe(12));
  expect(get.mock.calls.map(([url]) => url)).toEqual([
    '/books/hadith/sahih-bukhari/12',
    '/books/hadith/sahih-bukhari/12',
  ]);
});
