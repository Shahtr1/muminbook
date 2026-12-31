import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import { maxWindowTabs, windowTabLimitMessage } from '@muminbook/core';
import {
  SadaPlaybackProvider,
  defaultSadaWorkspace,
  type SadaWorkspace,
} from '@muminbook/sada';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SadaRoute } from '../SadaRoute';

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
  post: vi.fn(),
  error: vi.fn(),
  openWindowCount: 0,
}));
vi.mock('@/lib/api/apiClient', () => ({ default: mocks }));
vi.mock('@muminbook/web/transport', () => ({ default: mocks }));
vi.mock('@/features/auth/useAuth', () => ({
  AUTH: 'auth',
  default: () => ({ user: { _id: 'reader' } }),
}));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ error: mocks.error }),
}));
vi.mock('../../../windows/hooks/useWindows', () => ({
  useWindows: () => ({
    windows: Array.from({ length: mocks.openWindowCount }),
    isPending: false,
  }),
}));

const sets = [
  {
    id: '7',
    name: 'Mishary Rashid Alafasy',
    style: null,
    qiraat: null,
    beta: false,
  },
  { id: '2', name: 'Abdul Basit', style: null, qiraat: null, beta: false },
];

function setup(
  path: string,
  saved: SadaWorkspace = defaultSadaWorkspace,
  getCatalog = async () => sets
) {
  let workspace = saved;
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  client.setQueryData(['auth'], { _id: 'reader' });
  mocks.get.mockImplementation(async (url: string) => {
    if (url === '/windows/sada') return workspace;
    if (url === '/books/quran-recitations') return getCatalog();
    throw new Error(`Unexpected request ${url}`);
  });
  mocks.patch.mockImplementation(
    async (url: string, patch: Partial<SadaWorkspace>) => {
      if (url !== '/windows/sada') throw new Error(`Unexpected request ${url}`);
      workspace = { ...workspace, ...patch };
      return workspace;
    }
  );
  mocks.post.mockImplementation(
    async (
      url: string,
      playlist: NonNullable<SadaWorkspace['playlists']>[number]
    ) => {
      if (url !== '/windows/sada/playlists')
        throw new Error(`Unexpected request ${url}`);
      workspace = {
        ...workspace,
        playlists: [...(workspace.playlists ?? []), playlist],
      };
      return playlist;
    }
  );
  render(
    <DesignProvider>
      <QueryClientProvider client={client}>
        <SadaPlaybackProvider preview>
          <MemoryRouter initialEntries={[path]}>
            <Location />
            <Routes>
              <Route path="/" element={<p>Dashboard</p>} />
              <Route path="/sada" element={<SadaRoute />} />
            </Routes>
          </MemoryRouter>
        </SadaPlaybackProvider>
      </QueryClientProvider>
    </DesignProvider>
  );
}

function Location() {
  const { pathname, search } = useLocation();
  return <output aria-label="Location">{pathname + search}</output>;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.openWindowCount = 0;
});
afterEach(cleanup);

it('retries a failed catalog load before applying the requested reciter', async () => {
  const getCatalog = vi
    .fn()
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce(sets);
  setup('/sada?reciter=7', defaultSadaWorkspace, getCatalog);
  const retry = await screen.findByRole('button', {
    name: 'Retry loading page',
  });
  expect(mocks.patch.mock.calls.some(([, patch]) => 'reciter' in patch)).toBe(
    false
  );
  fireEvent.click(retry);
  expect(await screen.findByPlaceholderText('Search by surah')).toBeVisible();
  expect(getCatalog).toHaveBeenCalledTimes(2);
});

it('prevents a reciter link from opening another window at the account limit', async () => {
  mocks.openWindowCount = maxWindowTabs;
  setup('/sada?reciter=7');
  expect(await screen.findByText('Dashboard')).toBeVisible();
  expect(mocks.error).toHaveBeenCalledWith({ message: windowTabLimitMessage });
  expect(mocks.patch).not.toHaveBeenCalled();
});

it('applies a reciter link once and preserves a query typed afterward', async () => {
  setup('/sada?reciter=7');
  const search = await screen.findByPlaceholderText('Search by surah');
  await waitFor(() =>
    expect(screen.getByLabelText('Location')).toHaveTextContent(/^\/sada$/)
  );
  fireEvent.change(search, { target: { value: 'Anaam' } });
  await waitFor(() => {
    expect(
      screen.getByRole('button', { name: /Al-An'am.*Alafasy/ })
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /Al-Fatihah.*Alafasy/ })
    ).not.toBeInTheDocument();
    expect(mocks.patch).toHaveBeenCalledWith(
      '/windows/sada',
      expect.objectContaining({ search: 'Anaam' })
    );
  });
  expect(
    mocks.patch.mock.calls.filter(([, patch]) => patch.reciter === '7')
  ).toHaveLength(1);
});

it('discards unknown reciter links and searches the catalog by exact surah number in the overlay', async () => {
  setup('/sada?reciter=unknown');
  await screen.findByRole('main', { name: 'Sada' });
  await waitFor(() =>
    expect(screen.getByLabelText('Location')).toHaveTextContent(/^\/sada$/)
  );
  expect(mocks.patch.mock.calls.some(([, patch]) => 'reciter' in patch)).toBe(
    false
  );
  fireEvent.click(screen.getByRole('button', { name: 'Recitation list' }));
  await waitFor(() =>
    expect(screen.getByLabelText('Location')).toHaveTextContent(
      /^\/sada\?list=1$/
    )
  );
  const overlay = await screen.findByRole('dialog', {
    name: 'Recitation list',
  });
  await waitFor(() => expect(overlay).toHaveAttribute('data-state', 'open'));
  const dialog = within(overlay);
  fireEvent.change(dialog.getByPlaceholderText('Search recitations'), {
    target: { value: '۰۶' },
  });
  expect(dialog.getAllByRole('button', { name: /Al-An'am/ })).toHaveLength(2);
  expect(
    dialog.queryByRole('button', { name: /Al-Fatihah/ })
  ).not.toBeInTheDocument();
  fireEvent.change(dialog.getByPlaceholderText('Search recitations'), {
    target: { value: 'missing' },
  });
  expect(dialog.getByText('No matching recitations.')).toBeVisible();
  fireEvent.click(
    dialog.getByRole('button', { name: 'Close recitation list' })
  );
  await waitFor(() =>
    expect(screen.getByLabelText('Location')).toHaveTextContent(/^\/sada$/)
  );
  fireEvent.click(
    within(screen.getByRole('group', { name: 'Sada view' })).getByRole(
      'button',
      { name: 'Now Playing' }
    )
  );
  expect(await screen.findByText('Choose a recording in Browse')).toBeVisible();
});

it('saves all filtered playlist matches once while retaining earlier selections', async () => {
  setup(
    '/sada',
    { ...defaultSadaWorkspace, open: true, category: 'Playlists' },
    async () => [
      ...sets,
      { ...sets[0], id: '173', name: 'Alafasy Streaming', style: 'Murattal' },
    ]
  );
  fireEvent.click(
    await screen.findByRole('button', { name: 'Create playlist' })
  );
  const dialog = within(
    await screen.findByRole('dialog', { name: 'Create playlist' })
  );
  fireEvent.change(dialog.getByRole('textbox', { name: 'Playlist name' }), {
    target: { value: 'Reciter collection' },
  });
  const search = dialog.getByRole('searchbox');
  fireEvent.change(search, { target: { value: 'Al-Fatihah' } });
  expect(
    dialog.queryByRole('checkbox', { name: /Streaming/ })
  ).not.toBeInTheDocument();
  fireEvent.click(dialog.getByRole('checkbox', { name: /Al-Fatihah.*Basit/ }));
  fireEvent.click(
    dialog.getByRole('checkbox', { name: /Al-Fatihah.*Alafasy/ })
  );
  fireEvent.change(search, { target: { value: 'afasy' } });
  const selectAll = dialog.getByRole('button', { name: 'Select all matches' });
  fireEvent.click(selectAll);
  expect(selectAll).toBeDisabled();
  expect(dialog.getByText('115 selected')).toBeVisible();
  fireEvent.click(dialog.getByRole('button', { name: 'Save playlist' }));
  expect(
    await screen.findByRole('button', {
      name: /Reciter collection.*115 recitations/,
    })
  ).toBeVisible();
  expect(mocks.post).toHaveBeenCalledExactlyOnceWith(
    '/windows/sada/playlists',
    {
      id: expect.any(String),
      title: 'Reciter collection',
      trackIds: [
        '2:1',
        ...Array.from({ length: 114 }, (_, index) => `7:${index + 1}`),
      ],
    }
  );
});
