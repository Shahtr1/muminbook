import { SuhufWorkspaceContext } from '../../workspace/SuhufWorkspaceContext';
import type { WorkspaceContext } from '../../workspace/workspaceTypes';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { expect, it, vi } from 'vitest';
import {
  annotationQueryKey,
  createBookAnnotation,
  deleteBookAnnotation,
  updateBookAnnotation,
  type BookAnnotation,
} from '../../services/suhuf.service';
import {
  nextPendingAnnotationId,
  useCreateBookAnnotation,
  useDeleteBookAnnotation,
  useEditBookComment,
  useVisibleBookAnnotations,
} from '../useBookAnnotationChanges';

vi.mock('../../services/suhuf.service', () => ({
  annotationQueryKey: (workspaceId: string) => [
    'suhuf',
    workspaceId,
    'annotations',
  ],
  createBookAnnotation: vi.fn(),
  deleteBookAnnotation: vi.fn(async () => undefined),
  updateBookAnnotation: vi.fn(async () => ({ comment: 'Edited' })),
}));

const annotationInput = {
  source: 'indopak',
  passage: 1,
  selectedText: 'Selected words',
  comment: 'Reading note',
  color: 'yellow' as const,
};
const annotation: BookAnnotation = {
  ...annotationInput,
  _id: 'saved',
  passage: '1',
  uuid: 1,
  edition: 'indopak',
  kind: 'ayah',
  label: '1:1',
  offset: 0,
  createdAt: '2026-12-31',
  updatedAt: '2026-12-31',
  status: 'current',
};

function setup() {
  const client = new QueryClient();
  const listKey = [...annotationQueryKey('study'), 'indopak'];
  const passageKey = [...annotationQueryKey('study'), 'bookmarks', 'indopak'];
  const list = {
    pages: [{ items: [{ _id: 'saved', comment: 'Original' }] }],
    pageParams: [undefined],
  };
  const passage = { items: [{ _id: 'saved' }], nextCursor: null };
  client.setQueryData(listKey, list);
  client.setQueryData(passageKey, passage);
  const workspace =
    (id: string) =>
    ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>
        <SuhufWorkspaceContext.Provider
          value={{ suhuf: { _id: id } } as WorkspaceContext}
        >
          {children}
        </SuhufWorkspaceContext.Provider>
      </QueryClientProvider>
    );
  return {
    client,
    listKey,
    passageKey,
    passage,
    wrapper: workspace('study'),
    workspace,
  };
}

it('keeps a pending mark and its eventual cache update inside one Suhuf', async () => {
  const { client, listKey, wrapper, workspace } = setup();
  const page = { pages: [{ items: [] }], pageParams: [undefined] };
  client.setQueryData(listKey, page);
  const otherKey = [...annotationQueryKey('other'), 'indopak'];
  client.setQueryData(otherKey, page);
  const wait = Promise.withResolvers<BookAnnotation>();
  vi.mocked(createBookAnnotation).mockReturnValueOnce(wait.promise);
  const first = renderHook(
    () => ({
      create: useCreateBookAnnotation(),
      items: useVisibleBookAnnotations(client.getQueryData(listKey), 'indopak'),
    }),
    { wrapper }
  );
  const other = renderHook(
    () => useVisibleBookAnnotations(client.getQueryData(otherKey), 'indopak'),
    { wrapper: workspace('other') }
  );
  act(() =>
    first.result.current.create.mutate({
      input: annotationInput,
      id: nextPendingAnnotationId(),
      label: '1:1',
    })
  );
  await waitFor(() => expect(first.result.current.items).toHaveLength(1));
  expect(other.result.current).toEqual([]);
  wait.resolve(annotation);
  await waitFor(() => expect(first.result.current.items[0]?._id).toBe('saved'));
  expect(client.getQueryData(otherKey)).toEqual(page);
});

it('removes an item from the list and invalidates the toolbar lookup without crashing', async () => {
  const { client, listKey, passageKey, passage, wrapper } = setup();
  const { result } = renderHook(useDeleteBookAnnotation, { wrapper });
  await act(() => result.current.mutateAsync('saved'));
  expect(deleteBookAnnotation).toHaveBeenCalledWith('study', 'saved');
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
  expect(updateBookAnnotation).toHaveBeenCalledWith('study', 'saved', {
    comment: 'Edited',
  });
  expect(client.getQueryData(listKey)).toMatchObject({
    pages: [{ items: [{ _id: 'saved', comment: 'Edited' }] }],
  });
  expect(client.getQueryData(passageKey)).toEqual(passage);
});

it('shows a pending annotation only for its source and replaces it with one saved record', async () => {
  const { client, listKey, wrapper } = setup();
  const emptyPage = { pages: [{ items: [] }], pageParams: [undefined] };
  client.setQueryData(listKey, emptyPage);
  const save = Promise.withResolvers<BookAnnotation>();
  vi.mocked(createBookAnnotation).mockReturnValueOnce(save.promise);
  const id = nextPendingAnnotationId();
  const { result, rerender } = renderHook(
    ({ source }) => {
      const create = useCreateBookAnnotation();
      const items = useVisibleBookAnnotations(
        client.getQueryData(listKey),
        source
      );
      return { create, items };
    },
    { wrapper, initialProps: { source: 'indopak' } }
  );
  act(() =>
    result.current.create.mutate({ input: annotationInput, id, label: '1:1' })
  );
  await waitFor(() =>
    expect(result.current.items).toEqual([
      expect.objectContaining({
        _id: id,
        pending: true,
        selectedText: annotationInput.selectedText,
      }),
    ])
  );
  rerender({ source: 'sahih' });
  expect(result.current.items).toEqual([]);
  rerender({ source: 'indopak' });
  save.resolve(annotation);
  await waitFor(() =>
    expect(result.current.items).toEqual([{ ...annotation, optimisticId: id }])
  );

  vi.mocked(createBookAnnotation).mockResolvedValueOnce(annotation);
  await act(() =>
    result.current.create.mutateAsync({
      input: annotationInput,
      id: nextPendingAnnotationId(),
      label: '1:1',
    })
  );
  await waitFor(() => expect(result.current.items).toHaveLength(1));
  expect(client.getQueryData(listKey)).toMatchObject({
    pages: [{ items: [{ _id: 'saved', optimisticId: id }] }],
  });
});

it('restores a hidden annotation after deletion fails and refreshes the text after an edit', async () => {
  const { client, listKey, wrapper } = setup();
  const other = { ...annotation, _id: 'other', source: 'sahih' };
  client.setQueryData(listKey, {
    pages: [{ items: [annotation, other] }],
    pageParams: [undefined],
  });
  const deletion = Promise.withResolvers<void>();
  vi.mocked(deleteBookAnnotation).mockReturnValueOnce(deletion.promise);
  const edit = Promise.withResolvers<BookAnnotation>();
  vi.mocked(updateBookAnnotation).mockReturnValueOnce(edit.promise);
  const { result } = renderHook(
    () => {
      const remove = useDeleteBookAnnotation();
      const change = useEditBookComment();
      const items = useVisibleBookAnnotations(client.getQueryData(listKey));
      return { items, remove, change };
    },
    { wrapper }
  );
  act(() => result.current.remove.mutate(annotation._id));
  await waitFor(() => expect(result.current.items).toEqual([other]));
  deletion.reject(new Error('Offline'));
  await waitFor(() =>
    expect(result.current.items).toEqual([annotation, other])
  );

  act(() =>
    result.current.change.mutate({
      id: annotation._id,
      comment: 'Pending edit',
    })
  );
  await waitFor(() =>
    expect(result.current.items).toEqual([
      { ...annotation, comment: 'Pending edit', pending: true },
      other,
    ])
  );
  const saved = {
    ...annotation,
    comment: 'Saved edit',
    updatedAt: '2027-01-01',
  };
  edit.resolve(saved);
  await waitFor(() => expect(result.current.items).toEqual([saved, other]));
});
