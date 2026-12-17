import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { AnalyticsApp } from '@muminbook/core';
import { postInBackground } from '@/lib/api/apiClient';
import { useAppUsage } from '../useAppUsage';

vi.mock('@/lib/api/apiClient', () => ({ postInBackground: vi.fn() }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.mocked(postInBackground).mockReset();
});

it('counts each foreground app once for the signed-in account and cancels on account change', () => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  const send = vi.mocked(postInBackground).mockResolvedValue(undefined);
  const { rerender } = renderHook(
    ({ user, app }: { user: string; app: AnalyticsApp }) =>
      useAppUsage(user, app),
    { initialProps: { user: 'one', app: 'suhuf' } }
  );
  rerender({ user: 'one', app: 'sada' });
  rerender({ user: 'one', app: 'suhuf' });
  expect(send.mock.calls.map(([, body]) => body)).toEqual([
    { app: 'suhuf' },
    { app: 'sada' },
  ]);
  const previousSignal = send.mock.calls[0]?.[2];
  rerender({ user: 'two', app: 'suhuf' });
  expect(send).toHaveBeenCalledTimes(3);
  expect(previousSignal?.aborted).toBe(true);
});

it('waits for foreground visibility and retries a failed send on a later entry', async () => {
  const visibility = vi
    .spyOn(document, 'visibilityState', 'get')
    .mockReturnValue('hidden');
  const send = vi
    .mocked(postInBackground)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue(undefined);
  renderHook(() => useAppUsage('one', 'explorer'));
  expect(send).not.toHaveBeenCalled();

  visibility.mockReturnValue('visible');
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(send).toHaveBeenCalledTimes(1);
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
});
