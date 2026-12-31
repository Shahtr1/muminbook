import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import Login from '../pages/Login';

const session = vi.hoisted(() => ({ android: false, login: vi.fn() }));
vi.mock('@/app/platform/platform', () => ({
  get isNativeApp() {
    return session.android;
  },
  get isAndroidApp() {
    return session.android;
  },
}));
vi.mock('@/app/platform/android/AndroidQuickActions', () => ({
  AndroidQuickActions: () => null,
}));
vi.mock('@/app/platform/useOnline', () => ({ useOnline: () => true }));
vi.mock('@/lib/api/backendConnection', () => ({ warmBackend: vi.fn() }));
vi.mock('@/features/auth/auth.service', () => ({ login: session.login }));

function Destination() {
  const { pathname, search, hash } = useLocation();
  return <p>Arrived at {pathname + search + hash}</p>;
}

it.each([
  {
    android: false,
    redirectUrl: '/library/my-files/Notes?view=list#draft',
    destination: '/library/my-files/Notes?view=list#draft',
  },
  {
    android: true,
    redirectUrl: '/android/suhuf/downloads',
    destination: '/dashboard',
  },
  { android: true, redirectUrl: '/sada', destination: '/dashboard' },
  { android: true, redirectUrl: undefined, destination: '/dashboard' },
  {
    android: true,
    redirectUrl: '/sada',
    destination: '/account/deactivated',
    accountStatus: 'deactivated',
  },
])(
  'lands at $destination after sign-in',
  async ({ android, redirectUrl, destination, accountStatus }) => {
    session.android = android;
    session.login.mockResolvedValue({ accountStatus });
    render(
      <DesignProvider>
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter
            initialEntries={[{ pathname: '/login', state: { redirectUrl } }]}
          >
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="*" element={<Destination />} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      </DesignProvider>
    );
    fireEvent.change(screen.getByPlaceholderText('Email address'), {
      target: { value: 'reader@example.test' },
    });
    fireEvent.change(screen.getByPlaceholderText('Password'), {
      target: { value: 'password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(`Arrived at ${destination}`)).toBeVisible();
  }
);
