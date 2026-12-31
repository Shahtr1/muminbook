import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  deleteResource,
  emptyTrash,
  restoreAllFromTrash,
  restoreFromTrash,
} from '../../../files/resources.service';
import { useDeleteResource } from '../useDeleteResource';
import { useEmptyTrashResource } from '../useEmptyTrashResource';
import { useRestoreAllResource } from '../useRestoreAllResource';
import { useRestoreFromTrashResource } from '../useRestoreFromTrashResource';

vi.mock('../../../files/resources.service', () => ({
  deleteResource: vi.fn(),
  emptyTrash: vi.fn(),
  restoreAllFromTrash: vi.fn(),
  restoreFromTrash: vi.fn(),
}));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({ useXToast: vi.fn() }));

const toast = {
  startLoading: vi.fn(),
  stopLoading: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
};
const trashKey = ['trash'];
const emptyKey = ['isTrashEmpty'];
const parentKey = ['resources', 'my-files/notes'];
const unrelatedKey = ['resources', 'my-files/research'];
const overviewKey = ['overview'];
const allKeys = [trashKey, emptyKey, parentKey, unrelatedKey, overviewKey];

function useTrashActions() {
  const deletion = useDeleteResource();
  const empty = useEmptyTrashResource();
  const restoreAll = useRestoreAllResource();
  const restoreOne = useRestoreFromTrashResource();
  return {
    deletion: () => deletion.mutateAsync('note'),
    empty: () => empty.mutateAsync(),
    restoreAll: () => restoreAll.mutateAsync(),
    restoreOne: () =>
      restoreOne.mutateAsync({ id: 'note', path: 'my-files/notes/note.txt' }),
  };
}

function renderActions() {
  const client = new QueryClient();
  for (const key of allKeys) client.setQueryData(key, []);
  const { result } = renderHook(useTrashActions, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  return {
    result,
    invalidated: () =>
      allKeys.filter((key) => client.getQueryState(key)?.isInvalidated),
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(useXToast).mockReturnValue(toast as ReturnType<typeof useXToast>);
});

it.each([
  {
    action: 'deletion',
    service: deleteResource,
    args: ['note'],
    refreshed: [trashKey, emptyKey],
  },
  {
    action: 'empty',
    service: emptyTrash,
    args: [],
    refreshed: [trashKey, emptyKey],
  },
  {
    action: 'restoreOne',
    service: restoreFromTrash,
    args: ['note'],
    refreshed: [trashKey, emptyKey, parentKey, overviewKey],
  },
  {
    action: 'restoreAll',
    service: restoreAllFromTrash,
    args: [],
    refreshed: allKeys,
  },
] as const)(
  '$action refreshes only the affected caches after success',
  async ({ action, service, args, refreshed }) => {
    const { result, invalidated } = renderActions();
    await act(async () => {
      await result.current[action]();
    });
    expect(service).toHaveBeenCalledExactlyOnceWith(...args);
    expect(invalidated()).toEqual(refreshed);
    expect(toast.success).toHaveBeenCalledOnce();
    expect(toast.stopLoading).toHaveBeenCalledOnce();
  }
);

it('retains cached items and clears the loading toast when a deletion fails', async () => {
  const denied = new Error('Delete failed');
  vi.mocked(deleteResource).mockRejectedValueOnce(denied);
  const { result, invalidated } = renderActions();
  await act(async () => {
    await expect(result.current.deletion()).rejects.toBe(denied);
  });
  expect(invalidated()).toEqual([]);
  expect(toast.error).toHaveBeenCalledOnce();
  expect(toast.error.mock.lastCall?.[0]).toBe(denied);
  expect(toast.success).not.toHaveBeenCalled();
  expect(toast.stopLoading).toHaveBeenCalledOnce();
});
