import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { togglePin } from '../../files/resources.service';
import { useTogglePinResource } from '../useTogglePinResource';

const toast = vi.hoisted(() => ({
  startLoading: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  stopLoading: vi.fn(),
}));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => toast,
}));
vi.mock('../../files/resources.service', () => ({ togglePin: vi.fn() }));
beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

it('deduplicates pending pin requests and updates folder caches only after a successful retry', async () => {
  const client = new QueryClient();
  const first = ['resources', 'my-files'];
  const second = ['resources', 'my-files/Study'];
  const selected = { _id: 'folder', pinned: false };
  const unrelated = { _id: 'note', pinned: false };
  client.setQueryData(first, [selected, unrelated]);
  client.setQueryData(second, [selected]);
  const request =
    Promise.withResolvers<Awaited<ReturnType<typeof togglePin>>>();
  vi.mocked(togglePin)
    .mockReturnValueOnce(request.promise)
    .mockResolvedValueOnce(undefined);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(useTogglePinResource, { wrapper });
  const pin = () => result.current.toggle({ id: 'folder', pinned: false });
  act(() => {
    pin();
    pin();
  });
  await waitFor(() => expect(result.current.isPinPending).toBe(true));
  expect(togglePin).toHaveBeenCalledExactlyOnceWith('folder');
  const failure = new Error('Offline');
  request.reject(failure);
  await waitFor(() => expect(result.current.isPinPending).toBe(false));
  expect(toast.error).toHaveBeenCalled();
  expect(client.getQueryData(first)).toEqual([selected, unrelated]);
  act(pin);
  await waitFor(() =>
    expect(client.getQueryData(first)).toEqual([
      { ...selected, pinned: true },
      unrelated,
    ])
  );
  expect(client.getQueryData(second)).toEqual([{ ...selected, pinned: true }]);
});
