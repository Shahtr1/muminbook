import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { windowsQueryKey } from '@/app/windows/window.service';
import { useOpenSuhuf } from '../useOpenSuhuf';

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
  toast: {
    startLoading: vi.fn(),
    stopLoading: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
    errorWithRetry: vi.fn(),
  },
}));
vi.mock('@muminbook/web/transport', () => ({ default: { post: mocks.post } }));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => mocks.toast,
}));

function Controls() {
  const open = useOpenSuhuf();
  const { pathname } = useLocation();
  return (
    <>
      <button type="button" onClick={open}>
        Open Suhuf
      </button>
      <output aria-label="Current page">{pathname}</output>
    </>
  );
}

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

it('retries a failed creation and registers the new window exactly once before navigating', async () => {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });
  client.setQueryData(['auth'], { _id: 'reader' });
  const existing = [
    { _id: 'first', type: 'Suhuf', typeId: { title: 'Untitled Suhuf' } },
    { _id: 'second', type: 'Suhuf', typeId: { title: '(1) Untitled Suhuf' } },
  ];
  client.setQueryData(windowsQueryKey, existing);
  const retryRequest = Promise.withResolvers<{
    suhufId: string;
    windowId: string;
  }>();
  mocks.post
    .mockRejectedValueOnce(new Error('Offline'))
    .mockReturnValueOnce(retryRequest.promise);
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/dashboard']}>
        <Controls />
      </MemoryRouter>
    </QueryClientProvider>
  );
  const open = screen.getByRole('button', { name: 'Open Suhuf' });
  fireEvent.click(open);
  await waitFor(() => expect(mocks.toast.errorWithRetry).toHaveBeenCalled());
  expect(screen.getByLabelText('Current page')).toHaveTextContent('/dashboard');
  expect(client.getQueryData(windowsQueryKey)).toEqual(existing);
  const retry = mocks.toast.errorWithRetry.mock.calls[0][1];
  act(() => {
    retry();
    retry();
  });
  await waitFor(() => expect(mocks.post).toHaveBeenCalledTimes(2));
  retryRequest.resolve({ suhufId: 'study', windowId: 'created' });
  await waitFor(() =>
    expect(screen.getByLabelText('Current page')).toHaveTextContent(
      '/suhuf/study'
    )
  );
  expect(mocks.post.mock.calls).toEqual([
    ['/suhuf', { title: '(2) Untitled Suhuf' }],
    ['/suhuf', { title: '(2) Untitled Suhuf' }],
  ]);
  expect(client.getQueryData(windowsQueryKey)).toEqual([
    ...existing,
    {
      _id: 'created',
      type: 'Suhuf',
      typeId: { _id: 'study', title: '(2) Untitled Suhuf' },
    },
  ]);
});
