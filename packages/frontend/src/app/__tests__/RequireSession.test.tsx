import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { RequireSession } from '../RequireSession';
import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import { BackendStartupError } from '@/lib/api/backendConnection';

const session = vi.hoisted(() => ({ useAuth: vi.fn(), platform: 'web' }));

vi.mock('@/features/auth/useAuth', () => ({ default: session.useAuth }));
vi.mock('@/app/platform/platform', () => ({
  get isNativeApp() {
    return session.platform !== 'web';
  },
  get isAndroidApp() {
    return session.platform === 'android';
  },
}));
vi.mock('@muminbook/web/ui/Loader', () => ({
  Loader: () => <p>Loading account</p>,
}));
vi.mock('@muminbook/web/ui/SomethingWentWrong', () => ({
  SomethingWentWrong: () => <p>Account unavailable</p>,
}));

function LoginDestination() {
  const { state } = useLocation();
  return <p>Login return path {state?.redirectUrl}</p>;
}

function renderSession() {
  render(
    <DesignProvider>
      <MemoryRouter
        initialEntries={['/library/my-files/Notes?view=list#draft']}
      >
        <Routes>
          <Route
            path="/library/*"
            element={
              <RequireSession>
                <p>Private page</p>
              </RequireSession>
            }
          />
          <Route path="/login" element={<LoginDestination />} />
        </Routes>
      </MemoryRouter>
    </DesignProvider>
  );
}

beforeEach(() => {
  session.platform = 'web';
  session.useAuth.mockReset();
});

it('renders the protected page for a signed-in user', () => {
  session.useAuth.mockReturnValue({ user: { _id: 'reader' } });

  renderSession();

  expect(screen.getByText('Private page')).toBeVisible();
});

it('preserves the full browser URL when the private page requires login', () => {
  session.useAuth.mockReturnValue({});
  renderSession();
  expect(
    screen.getByText(
      'Login return path /library/my-files/Notes?view=list#draft'
    )
  ).toBeVisible();
  expect(screen.queryByText('Private page')).toBeNull();
});

it.each([{}, { isError: true, error: { status: 401 } }])(
  'opens Android sign-in without a return path for session state %j',
  (auth) => {
    session.platform = 'android';
    session.useAuth.mockReturnValue(auth);
    renderSession();
    expect(
      screen.getByText('Login return path', { exact: true })
    ).toBeVisible();
    expect(screen.queryByText('Private page')).toBeNull();
  }
);

it('keeps the Android prayer shortcut available while the account loads', () => {
  session.platform = 'android';
  session.useAuth.mockReturnValue({ isLoading: true });

  renderSession();

  expect(screen.getByText('Loading account')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Adhan time' })).toHaveAttribute(
    'href',
    '/prayers'
  );
  expect(screen.getByRole('link', { name: 'Sada downloads' })).toHaveAttribute(
    'href',
    '/sada/downloads'
  );
});

it('offers Adhan and Sada when Android is offline', () => {
  session.platform = 'android';
  session.useAuth.mockReturnValue({ isPaused: true });
  const online = vi
    .spyOn(window.navigator, 'onLine', 'get')
    .mockReturnValue(false);

  try {
    renderSession();
    expect(screen.getByText('You’re offline')).toBeVisible();
    expect(screen.getByRole('link', { name: /adhan time/i })).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Sada downloads' })
    ).toHaveAttribute('href', '/sada/downloads');
  } finally {
    online.mockRestore();
  }
});

it('keeps an already-open account page if the Render wait expires', () => {
  session.useAuth.mockReturnValue({
    user: { _id: 'reader' },
    isError: true,
    error: new BackendStartupError(),
  });

  renderSession();

  expect(screen.getByText('Private page')).toBeVisible();
});

it('shows the existing web error screen when the session is offline', () => {
  session.useAuth.mockReturnValue({ isPaused: true });
  renderSession();

  expect(screen.getByText('Account unavailable')).toBeVisible();
  expect(screen.queryByText(/Login return path/)).toBeNull();
});

it.each(['android', 'ios'])('retries the account request on %s', (platform) => {
  session.platform = platform;
  const refetch = vi.fn();
  session.useAuth.mockReturnValue({
    isError: true,
    error: { status: 503 },
    refetch,
  });

  renderSession();

  expect(
    screen.getByText(
      platform === 'android' ? 'Can’t connect right now' : 'Account unavailable'
    )
  ).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(refetch).toHaveBeenCalledOnce();
});

it('uses the web error screen when the account request fails in a browser', () => {
  session.useAuth.mockReturnValue({ isError: true, error: { status: 503 } });

  renderSession();

  expect(screen.getByText('Account unavailable')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
  expect(screen.queryByRole('link', { name: 'ADHAN TIME' })).toBeNull();
});
