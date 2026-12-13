import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { AdminQuranSync, QuranSyncNotice } from '../AdminQuranSync';

const { get, post } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@muminbook/web/transport', () => ({ default: { get, post } }));

it('offers an overdue sync in Profile and clears the notice after a manual check', async () => {
  const overdue = {
    configured: true,
    hasActiveEdition: true,
    lastCheckedAt: '2026-12-04T12:00:00.000Z',
    due: true,
    running: false,
    lastResult: null,
  };
  get.mockResolvedValue(overdue);
  post.mockImplementation(async () => {
    get.mockResolvedValue({ ...overdue, due: false, lastResult: 'current' });
  });
  const client = new QueryClient();
  const view = render(
    <ChakraProvider value={defaultSystem}>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <QuranSyncNotice />
          <AdminQuranSync />
        </MemoryRouter>
      </QueryClientProvider>
    </ChakraProvider>
  );
  try {
    expect(
      await screen.findByRole('link', { name: 'Open Quran sync' })
    ).toHaveAttribute('href', '/admin/quran-sync');
    fireEvent.click(screen.getByRole('button', { name: 'Sync now' }));
    await screen.findByText('The Quran dataset is current.');
    expect(post).toHaveBeenCalledWith('/admin/quran-sync', {});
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
