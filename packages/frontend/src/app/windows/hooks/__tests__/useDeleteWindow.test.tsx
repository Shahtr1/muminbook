import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { deleteWindow, windowsQueryKey } from '../../window.service';
import { useDeleteWindow } from '../useDeleteWindow';

const toast = vi.hoisted(() => ({
  startLoading: vi.fn(),
  stopLoading: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => toast,
}));
vi.mock('../../window.service', async (original) => ({
  ...(await original<typeof import('../../window.service')>()),
  deleteWindow: vi.fn(),
}));

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

it('keeps the window and its working state after a failed delete, then removes only that window after retry', async () => {
  const client = new QueryClient();
  const subject = { _id: 'remove' };
  const other = { _id: 'keep' };
  const key = ['suhuf', 'remove'];
  const otherKey = ['suhuf', 'keep'];
  client.setQueryData(windowsQueryKey, [subject, other]);
  client.setQueryData(key, { title: 'First study workspace' });
  client.setQueryData([...key, 'annotations'], [{ comment: 'Private note' }]);
  client.setQueryData([...key, 'quran-reading-preferences'], {
    recordingSetId: '7',
  });
  client.setQueryData(otherKey, { title: 'Second study workspace' });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const error = new Error('Offline');
  vi.mocked(deleteWindow)
    .mockRejectedValueOnce(error)
    .mockResolvedValueOnce(undefined);
  const { result } = renderHook(useDeleteWindow, { wrapper });
  await act(async () => {
    await expect(
      result.current.mutateAsync({ id: subject._id, contentQueryKey: key })
    ).rejects.toThrow('Offline');
  });
  expect(toast.error).toHaveBeenCalled();
  expect(client.getQueryData(windowsQueryKey)).toEqual([subject, other]);
  expect(client.getQueryData(key)).toBeDefined();

  await act(async () => {
    await result.current.mutateAsync({ id: subject._id, contentQueryKey: key });
  });
  expect(vi.mocked(deleteWindow).mock.calls).toEqual([['remove'], ['remove']]);
  expect(client.getQueryData(windowsQueryKey)).toEqual([other]);
  expect(client.getQueryData(key)).toBeUndefined();
  expect(client.getQueriesData({ queryKey: key })).toEqual([]);
  expect(client.getQueryData(otherKey)).toEqual({
    title: 'Second study workspace',
  });
  expect(toast.stopLoading).toHaveBeenCalledTimes(2);
});
