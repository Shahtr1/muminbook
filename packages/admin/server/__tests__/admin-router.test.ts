import { withRequestOwner } from '@muminbook/server/requestOwner';
import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAdminInvitationHandlers } from '../controllers/admin-invitations.controller.js';
import { createAdminUserHandlers } from '../controllers/admin.controller.js';
import { createAdminUsersQuerySchema } from '../schemas/admin-users.schema.js';
import { listAdminAudit } from '../services/admin-audit.service.js';

vi.mock('../services/admin-audit.service.js', () => ({
  listAdminAudit: vi.fn(),
}));

const actor = new Types.ObjectId();
const target = new Types.ObjectId();
const querySchema = createAdminUsersQuerySchema(
  ['user', 'admin'],
  ['active', 'suspended']
);
const operations = {
  getAppAnalytics: vi.fn(),
  listUsers: vi.fn(async (query: unknown) => querySchema.parse(query)),
  getUser: vi.fn(async () => ({ _id: target })),
  performSupportAction: vi.fn(async () => {}),
  changeAccountState: vi.fn(async () => ({ emailSent: false })),
  inviteAccount: vi.fn(async () => {}),
  listInvitations:
    vi.fn<() => Promise<{ expiresAt: Date; acceptedAt?: Date }[]>>(),
};
const users = createAdminUserHandlers(operations);
const invitations = createAdminInvitationHandlers(operations);

function exchange(values: Partial<Request> = {}) {
  const req = {
    body: {},
    query: {},
    params: { id: target.toString() },
    ...values,
  } as Request;
  const status = vi.fn().mockReturnThis();
  const json = vi.fn();
  const res = { status, json } as unknown as Response;
  const next = vi.fn();
  withRequestOwner(async () => actor)(req, res, next);
  next.mockClear();
  return { req, res, next, status, json };
}

describe('Admin’s host operation boundary', () => {
  beforeEach(() => vi.clearAllMocks());

  it('passes validated ids to the configured account operation and returns its response', async () => {
    const { req, res, next, status, json } = exchange();
    await users.get(req, res, next);
    expect(operations.getUser).toHaveBeenCalledWith(target.toString());
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({ _id: target });
    expect(next).not.toHaveBeenCalled();
  });

  it('normalizes account search and rejects invalid filters through the host schema', async () => {
    const valid = exchange({
      query: {
        search: ' reader ',
        role: 'user',
        verification: 'verified',
        status: 'suspended',
        page: '2',
        sort: 'name',
        direction: 'asc',
      },
    });
    await users.list(valid.req, valid.res, valid.next);
    expect(valid.json).toHaveBeenCalledWith({
      search: 'reader',
      role: 'user',
      verification: 'verified',
      status: 'suspended',
      page: 2,
      sort: 'name',
      direction: 'asc',
    });

    for (const query of [
      { page: '0' },
      { page: ['1', '2'] },
      { role: 'owner' },
      { status: 'unknown' },
      { sort: 'password' },
      { searchField: 'password' },
      { direction: 'sideways' },
      { search: 'x'.repeat(121) },
    ]) {
      const invalid = exchange({ query });
      await users.list(invalid.req, invalid.res, invalid.next);
      expect(invalid.next).toHaveBeenCalled();
      expect(invalid.json).not.toHaveBeenCalled();
    }
  });

  it('uses the authenticated actor and ignores a different actor in request data', async () => {
    const { req, res, next, json } = exchange({
      params: { id: target.toString(), action: 'revoke-sessions' },
      body: { actorId: target.toString() },
    });
    await users.supportAction(req, res, next);
    expect(operations.performSupportAction).toHaveBeenCalledWith(
      actor,
      target,
      'revoke-sessions'
    );
    expect(json).toHaveBeenCalledWith({ message: 'Account action completed' });
    await users.audit(req, res, next);
    expect(listAdminAudit).toHaveBeenCalledWith(target);
  });

  it.each([
    ['suspend', { confirm: true }, false],
    ['suspend', { confirm: true, reason: ' policy review ' }, true],
    ['restore', { confirm: true }, true],
    ['delete', { confirm: true, reason: 'account request' }, false],
    [
      'delete',
      {
        confirm: false,
        reason: 'account request',
        password: 'example-password',
      },
      false,
    ],
    [
      'delete',
      {
        confirm: true,
        reason: 'account request',
        password: 'example-password',
      },
      true,
    ],
    ['unrecognized', { confirm: true }, false],
  ])('validates a %s account action (%j)', async (action, body, permitted) => {
    const { req, res, next, json } = exchange({
      params: { id: target.toString(), action },
      body,
    });
    await users.accountState(req, res, next);
    if (permitted) {
      expect(operations.changeAccountState).toHaveBeenCalledWith(
        actor,
        target,
        {
          action,
          reason: 'reason' in body ? body.reason.trim() : undefined,
          password: 'password' in body ? body.password : undefined,
        }
      );
      expect(json).toHaveBeenCalledWith({ emailSent: false });
    } else {
      expect(operations.changeAccountState).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalled();
    }
  });

  it('categorizes invitations and sends a validated email to the host', async () => {
    operations.listInvitations.mockResolvedValue([
      { expiresAt: new Date(0), acceptedAt: new Date(1000) },
      { expiresAt: new Date('2099-01-01') },
      { expiresAt: new Date(0) },
    ]);
    const list = exchange();
    await invitations.list(list.req, list.res, list.next);
    expect(list.json.mock.calls[0][0].map(({ status }) => status)).toEqual([
      'accepted',
      'pending',
      'expired',
    ]);

    const invite = exchange({ body: { email: 'Test@Example.org' } });
    await invitations.invite(invite.req, invite.res, invite.next);
    expect(operations.inviteAccount).toHaveBeenCalledWith(
      actor,
      'test@example.org'
    );
    expect(invite.status).toHaveBeenCalledWith(201);
    const invalid = exchange({ body: { email: { $eq: 'test@example.org' } } });
    await invitations.invite(invalid.req, invalid.res, invalid.next);
    expect(invalid.next).toHaveBeenCalled();
    expect(operations.inviteAccount).toHaveBeenCalledTimes(1);
  });
});
