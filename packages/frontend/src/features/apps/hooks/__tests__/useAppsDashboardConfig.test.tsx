import {
  defaultAppsDashboard,
  type AppsDashboardConfig,
} from '@muminbook/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import API from '@/lib/api/apiClient';
import { useAppsDashboardConfig } from '../useAppsDashboardConfig';

const { error } = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ error }),
}));
vi.mock('@/lib/api/apiClient', () => ({ default: { patch: vi.fn() } }));
vi.mock('@/features/account/user.service', () => ({ getUser: vi.fn() }));
const patch = vi.mocked(API.patch);

function setup() {
  const client = new QueryClient();
  const account = { _id: 'reader', appsDashboard: defaultAppsDashboard };
  const key = ['auth'];
  client.setQueryData(key, account);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(useAppsDashboardConfig, { wrapper });
  return { client, key, result };
}

beforeEach(() => {
  patch.mockReset();
  error.mockClear();
});

it('serializes rapid saves and prevents the first response from overwriting the latest draft', async () => {
  const first = Promise.withResolvers<AppsDashboardConfig>();
  const second = Promise.withResolvers<AppsDashboardConfig>();
  patch.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
  const { result } = setup();
  act(() => {
    result.current.save({ view: 'compact' });
    result.current.save({ sort: 'name-asc' });
  });
  await waitFor(() =>
    expect(result.current.config).toEqual({ view: 'compact', sort: 'name-asc' })
  );
  expect(patch).toHaveBeenCalledExactlyOnceWith('/user/apps-dashboard', {
    view: 'compact',
  });

  await act(async () => first.resolve({ view: 'compact', sort: 'default' }));
  await waitFor(() => expect(patch).toHaveBeenCalledTimes(2));
  expect(result.current.config).toEqual({ view: 'compact', sort: 'name-asc' });
  await act(async () => second.resolve({ view: 'compact', sort: 'name-asc' }));
  expect(error).not.toHaveBeenCalled();
});

it('leaves the new account unchanged if an old save and its queued successor finish after a switch', async () => {
  const first = Promise.withResolvers<AppsDashboardConfig>();
  patch.mockReturnValueOnce(first.promise);
  const { result, client, key } = setup();
  act(() => {
    result.current.save({ view: 'compact' });
    result.current.save({ sort: 'name-desc' });
  });
  await waitFor(() => expect(patch).toHaveBeenCalledOnce());
  const otherAccount = {
    _id: 'other',
    appsDashboard: { view: 'large', sort: 'default' },
  };
  act(() => client.setQueryData(key, otherAccount));
  await act(async () => first.resolve({ view: 'compact', sort: 'default' }));
  await waitFor(() => expect(client.isMutating()).toBe(0));
  expect(patch).toHaveBeenCalledOnce();
  expect(client.getQueryData(key)).toEqual(otherAccount);
});

it('skips unchanged settings and invalidates the account when the last save fails', async () => {
  patch.mockRejectedValueOnce(new Error('Offline'));
  const { result, client, key } = setup();
  act(() => result.current.save({ view: defaultAppsDashboard.view }));
  expect(patch).not.toHaveBeenCalled();
  act(() => result.current.save({ sort: 'name-desc' }));
  await waitFor(() =>
    expect(error).toHaveBeenCalledExactlyOnceWith({
      message: 'Could not save the Apps view. Try again.',
    })
  );
  expect(client.getQueryState(key)?.isInvalidated).toBe(true);
});
