import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { AppRoutes } from '../../routes';

it('renders and prepares a window supplied by route composition', async () => {
  const prepare = vi.fn(async () => {});

  render(
    <MemoryRouter initialEntries={['/test-window/example']}>
      <AppRoutes
        signedInLayout={() => <Outlet />}
        windowContributions={{
          Example: {
            window: {
              identity: { name: 'Example', icon: () => null },
              route: '/test-window/:id',
              prepare,
              contentQueryKey: (id) => ['example', id],
              rename: () => {},
            },
            element: <h1>Example window</h1>,
          },
        }}
      />
    </MemoryRouter>
  );

  expect(screen.getByRole('heading', { name: 'Example window' })).toBeVisible();
  await waitFor(() =>
    expect(prepare).toHaveBeenCalledExactlyOnceWith('/test-window/example')
  );
});
