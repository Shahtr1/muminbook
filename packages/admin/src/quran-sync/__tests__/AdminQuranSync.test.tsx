import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AppearanceProvider } from '@muminbook/web/ui/theme/ColorMode';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { AdminQuranSync, QuranSyncNotice } from '../AdminQuranSync';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@muminbook/web/transport', () => ({ default: { get, post } }));

it('checks the dataset first and clears the Profile notice after syncing', async () => {
  const overdue = {
    configured: true,
    hasActiveEdition: true,
    lastCheckedAt: '2026-12-04T12:00:00.000Z',
    due: true,
    running: false,
    activeOperation: null,
    lastResult: null,
    verification: null,
  };
  let status: Omit<typeof overdue, 'lastResult' | 'verification'> & {
    lastResult: string | null;
    verification: { ayat: number } | null;
  } = overdue;
  get.mockImplementation(async (url: string) =>
    url.endsWith('/recitations')
      ? {
          configured: true,
          syncedAt: null,
          count: 0,
          checkedCount: null,
          due: true,
        }
      : status
  );
  post.mockImplementation(async (url: string) => {
    if (url.endsWith('/check')) {
      status = {
        ...overdue,
        lastResult: 'verified',
        verification: { ayat: 6236 },
      };
      return;
    }
    status = { ...overdue, due: false, lastResult: 'current' };
  });
  const client = new QueryClient();
  const view = render(
    <ChakraProvider value={defaultSystem}>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <AppearanceProvider>
            <QuranSyncNotice />
            <AdminQuranSync />
          </AppearanceProvider>
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
  try {
    expect(
      await screen.findByRole('link', { name: 'Open Quran sync' })
    ).toHaveAttribute('href', '/admin/quran-sync');
    expect(screen.queryByRole('button', { name: 'Sync now' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check dataset' }));
    const syncButton = await screen.findByRole('button', { name: 'Sync now' });
    expect(post).toHaveBeenNthCalledWith(1, '/admin/quran-sync/check', {});
    expect(screen.getByText('6,236')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open Quran sync' })).toBeVisible();
    fireEvent.click(syncButton);
    await screen.findByText('The Quran dataset is current.');
    expect(post).toHaveBeenNthCalledWith(2, '/admin/quran-sync', {});
    await waitFor(() =>
      expect(
        screen.queryByRole('link', { name: 'Open Quran sync' })
      ).not.toBeInTheDocument()
    );
  } finally {
    view.unmount();
    client.clear();
  }
});
