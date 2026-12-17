import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import {
  configureWebTransport,
  type WebTransport,
} from '@muminbook/web/transport';
import { AppearanceProvider } from '@muminbook/web/ui/theme/ColorMode';
import {
  cleanup,
  configure,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminAccountState } from '../AdminAccountState';
import { AdminInvitationsPage } from '../AdminInvitationsPage';
import { AdminUserDetailsPage } from '../AdminUserDetailsPage';
import { AdminUsers } from '../AdminUsers';
import type { AdminUserDetails } from '../adminUsers.service';

const { confirm } = vi.hoisted(() => ({ confirm: vi.fn() }));
vi.mock('@muminbook/web/ui/modals/useModal', () => ({
  useModal: () => ({ confirm }),
}));

const createdAt = '2026-01-02T09:00:00.000Z';
const user: AdminUserDetails = {
  _id: 'reader',
  firstname: 'Test',
  lastname: 'Reader',
  email: 'reader@example.test',
  roles: ['user'],
  accountStatus: 'active',
  verified: false,
  createdAt,
  sessions: [],
};
const get = vi.fn();
const post = vi.fn();
const clients: QueryClient[] = [];
configure({ asyncUtilTimeout: 4_000 });
vi.setConfig({ testTimeout: 15_000 });

function renderPage(element: ReactNode, path = '/admin/users') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  clients.push(client);
  return render(
    <ChakraProvider value={defaultSystem}>
      <AppearanceProvider>
        <QueryClientProvider client={client}>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path="/admin/users/:id" element={element} />
              <Route path="*" element={element} />
            </Routes>
          </MemoryRouter>
        </QueryClientProvider>
      </AppearanceProvider>
    </ChakraProvider>
  );
}

beforeEach(() => {
  get.mockReset();
  post.mockReset();
  confirm.mockReset();
  configureWebTransport({ get, post } as unknown as WebTransport);
});

afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
});

describe('Admin account workflows', () => {
  it('keeps search and filters in navigation, returns to page one, and bounds pagination', async () => {
    get.mockImplementation(
      async (_path, { params }: { params: URLSearchParams }) => {
        const page = Number(params.get('page') ?? 1);
        return {
          users:
            params.get('search') === 'missing'
              ? []
              : [
                  user,
                  {
                    ...user,
                    _id: 'verified',
                    firstname: 'Verified',
                    verified: true,
                    accountStatusChangedAt: createdAt,
                    lastSignInAt: createdAt,
                  },
                ],
          page,
          hasNextPage: page === 1 && !params.has('search'),
        };
      }
    );
    renderPage(<AdminUsers />);
    expect(await screen.findByText('Test Reader')).toBeVisible();
    expect(screen.getByText('Unverified', { selector: 'span' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Page 2')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(await screen.findByText('Page 1')).toBeVisible();
    fireEvent.change(screen.getByRole('combobox', { name: 'Role' }), {
      target: { value: 'user' },
    });
    await waitFor(() =>
      expect(screen.getByRole('link', { name: /Test Reader/ })).toHaveAttribute(
        'href',
        '/admin/users/reader?role=user'
      )
    );

    fireEvent.change(screen.getByRole('combobox', { name: 'Role' }), {
      target: { value: '' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Search Account', exact: true })
    );
    const search = screen.getByRole('textbox', { name: /Search by name/ });
    fireEvent.change(search, { target: { value: ' missing ' } });
    fireEvent.click(
      screen.getByRole('button', { name: 'Apply Account search' })
    );
    expect(
      await screen.findByText('No accounts match your search.')
    ).toBeVisible();
    expect(get.mock.lastCall?.[1].params.toString()).toBe('search=missing');
  });

  it('recovers from a list failure without discarding the current filter', async () => {
    get
      .mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValueOnce({ users: [user], page: 1, hasNextPage: false });
    renderPage(<AdminUsers />, '/admin/users?status=active');
    expect(await screen.findByText(/couldn.t load users/i)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Test Reader')).toBeVisible();
    expect(
      get.mock.calls.map(([, options]) => options.params.toString())
    ).toEqual(['status=active', 'status=active']);
  });

  it('retries account details and requires confirmation before revoking sessions', async () => {
    get.mockImplementation(async (path: string) =>
      path.endsWith('/audit') ? [] : user
    );
    get.mockRejectedValueOnce(new Error('Unavailable'));
    confirm
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(true);
    post
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error('Could not resend'));
    renderPage(<AdminUserDetailsPage />, '/admin/users/reader?role=user');
    expect(
      await screen.findByText(/couldn.t load this account/i)
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(
      await screen.findByRole('heading', { name: 'Test Reader' })
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to users' })).toHaveAttribute(
      'href',
      '/admin/users?role=user'
    );
    expect(screen.getByText('No active sessions.')).toBeVisible();
    const signOut = screen.getByRole('button', {
      name: 'Sign out all devices',
    });
    fireEvent.click(signOut);
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
    expect(post).not.toHaveBeenCalled();
    fireEvent.click(signOut);
    expect(
      await screen.findByText('All devices were signed out.')
    ).toBeVisible();
    expect(post).toHaveBeenCalledWith(
      '/admin/users/reader/actions/revoke-sessions'
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Resend verification email' })
    );
    expect(await screen.findByText('Could not resend')).toBeVisible();
  });

  it.each([
    {
      gender: 'female',
      text: 'Female',
      sessions: [{ _id: 'session', createdAt, expiresAt: createdAt }],
    },
    {
      gender: 'male',
      text: 'Male',
      sessions: [
        {
          _id: 'session',
          userAgent: 'Study browser',
          createdAt,
          expiresAt: createdAt,
        },
      ],
    },
  ])(
    'shows $text account details and suppresses unavailable actions during deletion',
    async ({ gender, text, sessions }) => {
      get.mockImplementation(async (path: string) =>
        path.endsWith('/audit')
          ? [
              {
                _id: 'first',
                actorId: 'admin',
                action: 'suspend',
                outcome: 'succeeded',
                reason: 'Account review',
                createdAt,
              },
              {
                _id: 'second',
                actorId: 'admin',
                action: 'invite',
                outcome: 'failed',
                createdAt,
              },
            ]
          : {
              ...user,
              gender,
              verified: true,
              lastSignInAt: createdAt,
              accountStatusChangedAt: createdAt,
              accountStatus: 'deleting',
              dateOfBirth: createdAt,
              sessions,
            }
      );
      renderPage(<AdminUserDetailsPage />, '/admin/users/reader');
      expect(await screen.findByText(text)).toBeVisible();
      expect(
        screen.getByText(sessions[0].userAgent ?? 'Unknown browser')
      ).toBeVisible();
      expect(
        screen.getByText('Permanent deletion is in progress.')
      ).toBeVisible();
      expect(
        screen.queryByRole('heading', { name: 'Account support' })
      ).not.toBeInTheDocument();
      expect(await screen.findByText('Account review')).toBeVisible();
    }
  );

  it('keeps the confirmation open after a failed deletion and submits the reason and password on retry', async () => {
    post
      .mockRejectedValueOnce(new Error('Incorrect password'))
      .mockResolvedValueOnce({ emailSent: false });
    renderPage(<AdminAccountState user={user} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Permanently delete account' })
    );
    fireEvent.change(screen.getByLabelText(/Reason/), {
      target: { value: 'Account request' },
    });
    fireEvent.change(screen.getByLabelText(/Your admin password/), {
      target: { value: 'sample-password' },
    });
    const submit = screen.getByRole('button', {
      name: 'Confirm permanently delete account',
    });
    fireEvent.click(submit);
    expect(await screen.findByText('Incorrect password')).toBeVisible();
    fireEvent.click(submit);
    expect(
      await screen.findByText(
        'Account updated. The notification email could not be sent.'
      )
    ).toBeVisible();
    expect(post).toHaveBeenLastCalledWith('/admin/users/reader/state/delete', {
      confirm: true,
      reason: 'Account request',
      password: 'sample-password',
    });
  });

  it('permits restoring a suspended account without a reason and leaves protected accounts alone', async () => {
    post.mockResolvedValueOnce({ emailSent: true });
    const { unmount } = renderPage(
      <AdminAccountState user={{ ...user, accountStatus: 'suspended' }} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Restore account' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(post).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Restore account' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Confirm restore account' })
    );
    expect(
      await screen.findByText('Account updated and notification sent.')
    ).toBeVisible();
    expect(post).toHaveBeenLastCalledWith('/admin/users/reader/state/restore', {
      confirm: true,
      reason: undefined,
      password: undefined,
    });
    unmount();
    renderPage(<AdminAccountState user={{ ...user, roles: ['admin'] }} />);
    expect(
      screen.queryByRole('heading', { name: 'Account status controls' })
    ).not.toBeInTheDocument();
  });

  it('refreshes invitation history after sending and shows server conflicts', async () => {
    get.mockResolvedValueOnce([]).mockResolvedValue([
      {
        _id: 'one',
        email: 'one@example.test',
        expiresAt: createdAt,
        acceptedAt: createdAt,
        status: 'accepted',
      },
      {
        _id: 'two',
        email: 'two@example.test',
        expiresAt: createdAt,
        status: 'pending',
      },
    ]);
    post
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new Error('An invitation already exists'));
    renderPage(<AdminInvitationsPage />, '/admin/invitations');
    expect(await screen.findByText('No invitations sent yet.')).toBeVisible();
    const form = within(screen.getByRole('main', { name: 'Invitations' }));
    fireEvent.change(form.getByRole('textbox', { name: /Email address/ }), {
      target: { value: 'two@example.test' },
    });
    const send = form.getByRole('button', { name: 'Send invitation' });
    fireEvent.click(send);
    expect(await form.findByText('Invitation sent.')).toBeVisible();
    expect(form.getByText('two@example.test')).toBeVisible();
    expect(post).toHaveBeenCalledWith('/admin/invitations', {
      email: 'two@example.test',
    });
    fireEvent.click(send);
    expect(await form.findByText('An invitation already exists')).toBeVisible();
  });
});
