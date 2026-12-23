import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { AppearanceProvider } from '@muminbook/web/ui/theme/ColorMode';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { AUTH } from '@/features/auth/useAuth';
import { WindowMenu } from '../WindowMenu';

const { logout } = vi.hoisted(() => ({
  logout: vi.fn(),
}));
vi.mock('@/features/auth/auth.service', () => ({ logout }));
vi.mock('@/app/navigation/featureData', () => ({
  featureData: () => [
    { id: 'family-tree', label: 'Family Tree', link: '/features/family-tree' },
    { id: 'apps', label: 'Apps', link: '/features/apps' },
  ],
}));

function Location() {
  return <output data-testid="location">{useLocation().pathname}</output>;
}

function renderMenu(compact: boolean, roles = ['user']) {
  const client = new QueryClient();
  client.setQueryData([AUTH], { roles, firstname: 'User', verified: false });
  render(
    <ChakraProvider value={defaultSystem}>
      <AppearanceProvider>
        <WindowAppearanceContext.Provider
          value={{
            menu: {
              variant: 'plain',
              content: { minW: '120px' },
              item: { px: 2 },
              labelColor: 'brand.500',
            },
          }}
        >
          <QueryClientProvider client={client}>
            <MemoryRouter initialEntries={['/suhuf/study']}>
              <WindowMenu compact={compact} />
              <Location />
            </MemoryRouter>
          </QueryClientProvider>
        </WindowAppearanceContext.Provider>
      </AppearanceProvider>
    </ChakraProvider>
  );
  return client;
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('keeps Muminbook Library and feature destinations available in the window header', async () => {
  const input = userEvent.setup();
  renderMenu(false);
  await input.click(screen.getByText('Library'));
  expect(screen.getByTestId('location')).toHaveTextContent('/library');
  await input.click(screen.getByRole('button', { name: 'Features' }));
  await input.click(await screen.findByRole('menuitem', { name: 'Apps' }));
  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent('/features/apps')
  );

  await input.click(screen.getByRole('button', { name: 'Me' }));
  expect(
    await screen.findByRole('menuitem', { name: /^Profile/ })
  ).toBeVisible();
  expect(
    screen.queryByRole('menuitem', { name: 'Admin' })
  ).not.toBeInTheDocument();
  await input.click(
    screen.getByRole('menuitem', { name: 'Settings & Privacy' })
  );
  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/settings-and-privacy'
    )
  );
});

it('exposes the same destinations in compact navigation and shows Admin to administrators', async () => {
  const input = userEvent.setup();
  const client = renderMenu(true, ['admin']);
  const trigger = screen.getByRole('button', { name: 'Window navigation' });
  await input.click(trigger);
  await input.click(await screen.findByRole('menuitem', { name: 'Library' }));
  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent('/library')
  );
  await input.click(trigger);
  const account = await screen.findByRole('menuitem', { name: 'Me' });
  await input.click(account);
  expect(await screen.findByRole('menuitem', { name: 'Admin' })).toBeVisible();
  logout.mockResolvedValue({});
  await input.click(screen.getByRole('menuitem', { name: 'Logout' }));
  await waitFor(() =>
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  );
  expect(logout).toHaveBeenCalledTimes(1);
  expect(client.getQueryData([AUTH])).toBeUndefined();
});
