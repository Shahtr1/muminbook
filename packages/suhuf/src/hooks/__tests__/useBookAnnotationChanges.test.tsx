import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import {
  annotationQueryKey,
  deleteBookAnnotation,
  updateBookAnnotation,
} from '../../services/suhuf.service';
import {
  useDeleteBookAnnotation,
  useEditBookComment,
} from '../useBookAnnotationChanges';

vi.mock('../../services/suhuf.service', () => ({
  annotationQueryKey: ['suhuf-annotations'],
  deleteBookAnnotation: vi.fn(async () => undefined),
  updateBookAnnotation: vi.fn(async () => ({ comment: 'Edited' })),
}));

function setup() {
  const client = new QueryClient();
  const listKey = [...annotationQueryKey, 'indopak'];
  const passageKey = [...annotationQueryKey, 'bookmarks', 'indopak'];
  const list = {
    pages: [{ items: [{ _id: 'saved', comment: 'Original' }] }],
    pageParams: [undefined],
  };
  const passage = { items: [{ _id: 'saved' }], nextCursor: null };
  client.setQueryData(listKey, list);
  client.setQueryData(passageKey, passage);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, listKey, passageKey, passage, wrapper };
}

it('removes an item from the list and invalidates the toolbar lookup without crashing', async () => {
  const { client, listKey, passageKey, passage, wrapper } = setup();
  const { result } = renderHook(useDeleteBookAnnotation, { wrapper });
  await act(() => result.current.mutateAsync('saved'));
  expect(deleteBookAnnotation).toHaveBeenCalledWith('saved');
  expect(client.getQueryData(listKey)).toMatchObject({
    pages: [{ items: [] }],
  });
  expect(client.getQueryData(passageKey)).toEqual(passage);
  expect(client.getQueryState(passageKey)?.isInvalidated).toBe(true);
});

it('edits a comment while a bookmark status lookup is cached', async () => {
  const { client, listKey, passageKey, passage, wrapper } = setup();
  const { result } = renderHook(() => useEditBookComment(), { wrapper });
  await act(() =>
    result.current.mutateAsync({ id: 'saved', comment: 'Edited' })
  );
  expect(updateBookAnnotation).toHaveBeenCalledWith('saved', {
    comment: 'Edited',
  });
  expect(client.getQueryData(listKey)).toMatchObject({
    pages: [{ items: [{ _id: 'saved', comment: 'Edited' }] }],
  });
  expect(client.getQueryData(passageKey)).toEqual(passage);
});
