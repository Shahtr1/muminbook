import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useOpenLibrarySource } from '../useOpenLibrarySource';
import {
  getSuhuf,
  openSuhufSource,
  openWorkspaceTab,
  updateSuhufConfig,
} from '@muminbook/suhuf';

const { navigate, error, info, location } = vi.hoisted(() => ({
  navigate: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  location: { key: 'origin' },
}));
vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  useNavigate: () => navigate,
  useLocation: () => location,
}));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ error, info }),
}));
vi.mock('@muminbook/suhuf', () => ({
  openSuhufSource: vi.fn(),
  getSuhuf: vi.fn(),
  updateSuhufConfig: vi.fn(),
  openWorkspaceTab: vi.fn(),
  fileTabId: (id: string) => `file:${id}`,
  bookTabId: (id: string) => `book:${id}`,
  getWorkspacePanels: (config: { panels?: unknown[] } | undefined) =>
    config?.panels ?? [
      { tabs: [{ id: 'file:file-1', source: 'file-1', fileType: 'user' }] },
    ],
}));
beforeEach(() => {
  vi.resetAllMocks();
  location.key = 'origin';
});
function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  client.setQueryData(['auth'], { _id: 'account-1' });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { ...renderHook(useOpenLibrarySource, { wrapper }), client };
}

it('creates a fresh book workspace for each completed Library click', async () => {
  vi.mocked(openSuhufSource)
    .mockResolvedValueOnce({ suhufId: 'first', existing: false })
    .mockResolvedValueOnce({ suhufId: 'second', existing: false });
  const { result } = setup();
  await act(async () =>
    result.current('book', 'sahih', 'Saheeh International')
  );
  await act(async () =>
    result.current('book', 'sahih', 'Saheeh International')
  );
  expect(navigate.mock.calls).toEqual([['/suhuf/first'], ['/suhuf/second']]);
  expect(updateSuhufConfig).not.toHaveBeenCalled();
});

it('selects the owning pane and file before navigating to its saved workspace', async () => {
  vi.mocked(openSuhufSource).mockResolvedValue({
    suhufId: 'existing',
    existing: true,
  });
  vi.mocked(getSuhuf).mockResolvedValue({
    _id: 'existing',
    config: {},
  } as never);
  const patch = { layout: { isSplit: true } };
  vi.mocked(openWorkspaceTab).mockReturnValue({ patch } as never);
  vi.mocked(updateSuhufConfig).mockResolvedValue({
    _id: 'existing',
    config: patch,
  } as never);
  const { result, client } = setup();
  await act(async () => result.current('file', 'file-1', 'Notes'));
  expect(openWorkspaceTab).toHaveBeenCalledWith(
    {},
    { id: 'file:file-1', source: 'file-1', name: 'Notes', fileType: 'user' }
  );
  expect(updateSuhufConfig).toHaveBeenCalledWith('existing', {
    ...patch,
    tabsRevision: 0,
  });
  expect(client.getQueryData(['suhuf', 'existing'])).toEqual({
    _id: 'existing',
    config: patch,
  });
  expect(navigate).toHaveBeenCalledWith('/suhuf/existing');
  expect(info).toHaveBeenCalledWith(expect.stringContaining('Close this file'));
});

it('reports failed ownership resolution without moving the user, then permits a retry', async () => {
  const failure = new Error('Offline');
  vi.mocked(openSuhufSource)
    .mockRejectedValueOnce(failure)
    .mockResolvedValueOnce({ suhufId: 'new', existing: false });
  const { result } = setup();
  await act(async () => result.current('file', 'file-1', 'Notes'));
  expect(error).toHaveBeenCalledWith(failure);
  expect(navigate).not.toHaveBeenCalled();
  await act(async () => result.current('file', 'file-1', 'Notes'));
  expect(navigate).toHaveBeenCalledWith('/suhuf/new');
});

it('ignores duplicate taps and a response arriving after the account changes', async () => {
  let finish: (value: {
    suhufId: string;
    existing: boolean;
  }) => void = () => {};
  vi.mocked(openSuhufSource).mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    })
  );
  const { result, client } = setup();
  let first: Promise<boolean>;
  act(() => {
    first = result.current('file', 'file-1', 'Notes');
    void result.current('file', 'file-1', 'Notes');
  });
  expect(openSuhufSource).toHaveBeenCalledTimes(1);
  client.setQueryData(['auth'], { _id: 'account-2' });
  await act(async () => {
    finish({ suhufId: 'old-account', existing: false });
    await first;
  });
  expect(navigate).not.toHaveBeenCalled();
  expect(getSuhuf).not.toHaveBeenCalled();
});

it('activates an existing book workspace without creating a window or resetting its location', async () => {
  const tab = {
    id: 'book:sahih',
    source: 'sahih',
    fileType: 'reading',
    scrollPosition: 200,
  };
  const config = {
    panels: [
      { direction: 'right', fileType: 'reading', active: true, tabs: [tab] },
    ],
  };
  vi.mocked(getSuhuf).mockResolvedValue({
    _id: 'existing',
    title: 'Evening study',
    config,
  } as never);
  vi.mocked(openWorkspaceTab).mockReturnValue({ direction: 'right' } as never);
  const { result } = setup();
  await act(async () =>
    result.current('book', 'sahih', 'Saheeh International', 'existing')
  );
  expect(openSuhufSource).not.toHaveBeenCalled();
  expect(updateSuhufConfig).not.toHaveBeenCalled();
  expect(openWorkspaceTab).toHaveBeenCalledWith(config, {
    ...tab,
    name: 'Saheeh International',
  });
  expect(navigate).toHaveBeenCalledWith('/suhuf/existing');
  expect(info).toHaveBeenCalledWith('Opened in Evening study.');
});

it('does not re-add a book closed on another device while its chooser was open', async () => {
  vi.mocked(getSuhuf).mockResolvedValue({
    _id: 'existing',
    config: { panels: [] },
  } as never);
  const { result } = setup();
  await act(async () =>
    result.current('book', 'sahih', 'Saheeh International', 'existing')
  );
  expect(navigate).not.toHaveBeenCalled();
  expect(openSuhufSource).not.toHaveBeenCalled();
  expect(updateSuhufConfig).not.toHaveBeenCalled();
  expect(error).toHaveBeenCalledWith(
    expect.objectContaining({
      message: expect.stringContaining('no longer open'),
    })
  );
});

it('does not pull the user back after they navigate away while an open request is pending', async () => {
  let finish: (value: {
    suhufId: string;
    existing: boolean;
  }) => void = () => {};
  vi.mocked(openSuhufSource).mockReturnValue(
    new Promise((resolve) => {
      finish = resolve;
    })
  );
  const { result, rerender } = setup();
  let pending: Promise<boolean>;
  act(() => {
    pending = result.current('file', 'file-1', 'Notes');
  });
  location.key = 'another-page';
  rerender();
  await act(async () => {
    finish({ suhufId: 'new', existing: false });
    await pending;
  });
  expect(navigate).not.toHaveBeenCalled();
  expect(info).not.toHaveBeenCalled();
});
