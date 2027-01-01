import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  createRootFolder,
  listOwnedExplorerData,
} from '@muminbook/explorer-server';
import { sendMail } from '../../../utils/sendMail.js';
import { listAdminAudit } from '@muminbook/admin-server';
import { changeAdminAccountState } from '../services/admin-account-state.service.js';
import {
  getAdminUser,
  listAdminUsers,
} from '../services/admin-users.service.js';
import {
  inviteAccount,
  getSignupInvitation,
} from '../../auth/services/account-invitation.service.js';
import { createAccount, loginUser } from '../../auth/services/auth.service.js';
import {
  updateAppsDashboardHandler,
  updateProfileHandler,
} from '../controllers/user.controller.js';
import GenderType from '../genderType.js';
import UserModel from '../models/user.model.js';
import SessionModel from '../models/session.model.js';
import { AppUsage } from '../../windows/models/app-usage.model.js';
import { recordAppUsage } from '../../windows/services/app-usage.service.js';
import AccountChallengeModel from '../models/account-challenge.model.js';
import AccountInvitationModel from '../../auth/models/account-invitation.model.js';
import { isCurrentSessionVersion } from '../services/session.service.js';
import {
  deactivateAccount,
  reactivateAccount,
  requestLifecycleCode,
} from '../services/account-lifecycle.service.js';
import { requestAccountDeletion } from '../services/account-deletion.service.js';
import { purgeAccountData } from '../../../bootstrap/accountData.js';
import {
  confirmBackupForRecovery,
  replacePrimaryEmail,
  requestBackupEmail,
  requestNewPrimaryEmail,
  startEmailRecovery,
  verifyBackupEmail,
} from '../services/account-recovery.service.js';

vi.mock('../../../utils/sendMail.js');

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;
const choosePassword = 'correct-example-password';
const accountDetails = {
  firstname: 'Test',
  lastname: 'Reader',
  dateOfBirth: new Date('1990-01-01'),
  gender: GenderType.Female,
  password: choosePassword,
};

function sentCode() {
  const mail = vi.mocked(sendMail).mock.lastCall?.[0];
  return mail?.text.match(/\b[0-9]{6}\b/)?.[0] ?? '';
}

describe.skipIf(!mongoUri)('account workflows against MongoDB', () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri!, {
      dbName: `muminbook_account_test_${randomUUID().replace(/-/g, '')}`,
    });
    await Promise.all([
      AccountChallengeModel.init(),
      AccountInvitationModel.init(),
      UserModel.init(),
    ]);
    vi.mocked(sendMail).mockResolvedValue({
      data: { id: 'test-email' },
      error: null,
      headers: null,
    });
  }, 45_000);

  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      mongoose.connection.name.startsWith('muminbook_account_test_')
    )
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('records the first sign-in when a user registers', async () => {
    const email = 'new-registration@example.test';
    const { user } = await createAccount({ ...accountDetails, email });

    const account = await UserModel.findById(user._id).orFail();
    const session = await SessionModel.findOne({ userId: user._id }).orFail();
    expect(session.sessionVersion).toEqual(expect.any(String));
    expect(session.sessionVersion).toBe(account.sessionVersion);
    expect(account.accountStatusChangedAt).toBeInstanceOf(Date);
    expect(account.lastSignInAt).toBeInstanceOf(Date);
    expect(account.lastSignInAt!.getTime()).toBeGreaterThanOrEqual(
      session.createdAt.getTime()
    );
    await expect(getAdminUser(user._id.toString())).resolves.toMatchObject({
      accountStatus: 'active',
      accountStatusChangedAt: account.accountStatusChangedAt,
      lastSignInAt: account.lastSignInAt,
    });
  }, 15_000);

  it('requires a fresh sign-in for unversioned sessions', async () => {
    const email = 'versioned-session@example.test';
    const { user } = await createAccount({ ...accountDetails, email });
    await UserModel.updateOne(
      { _id: user._id },
      { $unset: { sessionVersion: '' } }
    );
    await SessionModel.deleteMany({ userId: user._id });
    const unversioned = await SessionModel.create({ userId: user._id });
    await expect(
      isCurrentSessionVersion(user._id, unversioned.sessionVersion)
    ).resolves.toBe(false);

    await loginUser({ email, password: choosePassword });

    const current = await SessionModel.findOne({
      userId: user._id,
      _id: { $ne: unversioned._id },
    }).orFail();
    expect(current.sessionVersion).toEqual(expect.any(String));
    await expect(
      isCurrentSessionVersion(user._id, current.sessionVersion)
    ).resolves.toBe(true);
  }, 15_000);

  it('saves app views and sorting independently for the signed-in account', async () => {
    const account = await UserModel.create({
      ...accountDetails,
      email: 'apps-view@example.test',
    });
    const other = await UserModel.create({
      ...accountDetails,
      email: 'apps-other@example.test',
    });
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();
    const patch = (body: object) =>
      updateAppsDashboardHandler(
        { userId: account._id, body } as Request,
        response as unknown as Response,
        next
      );
    await patch({ view: 'compact' });
    expect(response.json).toHaveBeenLastCalledWith({
      view: 'compact',
      sort: 'default',
    });
    await patch({ sort: 'name-desc' });
    expect(response.json).toHaveBeenLastCalledWith({
      view: 'compact',
      sort: 'name-desc',
    });
    await patch({ view: 'wrong' });
    expect(next).toHaveBeenCalledWith(expect.any(Error));
    await patch({ view: 'list' });
    await patch({ view: 'large', owner: other._id });
    expect(next).toHaveBeenCalledTimes(3);
    expect(
      (await UserModel.findById(account._id).lean())?.appsDashboard
    ).toEqual({ view: 'compact', sort: 'name-desc' });
    expect(
      (await UserModel.findById(other._id).lean())?.appsDashboard
    ).toBeUndefined();
  });

  it('updates the signed-in account profile and preserves account-managed fields', async () => {
    const email = 'profile-update@example.test';
    const account = await UserModel.create({ ...accountDetails, email });
    const request = {
      userId: account._id,
      body: {
        firstname: 'Amina',
        lastname: 'Khan',
        dateOfBirth: '1991-05-02',
        gender: GenderType.Female,
      },
    };
    const response = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();

    await updateProfileHandler(
      request as Request,
      response as unknown as Response,
      next
    );

    expect(next).not.toHaveBeenCalled();
    expect(response.status).toHaveBeenCalledWith(200);
    expect(await UserModel.findById(account._id).lean()).toMatchObject({
      email,
      firstname: 'Amina',
      lastname: 'Khan',
      dateOfBirth: new Date('1991-05-02'),
      gender: GenderType.Female,
    });
  });

  it('sorts matching accounts before pagination and uses the saved status date', async () => {
    const createdAt = new Date('2026-01-01T12:00:00Z');
    await UserModel.collection.insertMany(
      Array.from({ length: 26 }, (_, index) => ({
        ...accountDetails,
        firstname: `Reader ${String(25 - index).padStart(2, '0')}`,
        email: `table-sort-${index}@example.test`,
        createdAt: new Date(createdAt.getTime() + index * 60_000),
        accountStatusChangedAt: new Date(createdAt.getTime() + index * 60_000),
        verified: true,
      }))
    );
    const search = 'table-sort-';
    const first = await listAdminUsers({
      search,
      sort: 'name',
      direction: 'asc',
    });
    const second = await listAdminUsers({
      search,
      sort: 'name',
      direction: 'asc',
      page: 2,
    });
    expect(first.users).toHaveLength(25);
    expect(first.users[0]?.firstname).toBe('Reader 00');
    expect(first.hasNextPage).toBe(true);
    expect(second.users.map(({ firstname }) => firstname)).toEqual([
      'Reader 25',
    ]);
    expect(second.hasNextPage).toBe(false);
    const statuses = await listAdminUsers({
      search,
      sort: 'accountStatusChangedAt',
      direction: 'asc',
    });
    expect(statuses.users[0]?.accountStatusChangedAt).toEqual(createdAt);
    const signedUp = await listAdminUsers({
      search: '2026-01-01',
      searchField: 'createdAt',
    });
    expect(signedUp.users.some(({ email }) => email.startsWith(search))).toBe(
      true
    );
    const statusDate = await listAdminUsers({
      search: '2026-01-01',
      searchField: 'accountStatusChangedAt',
    });
    expect(statusDate.users.some(({ email }) => email.startsWith(search))).toBe(
      true
    );
    const invalidDate = await listAdminUsers({
      search: '2026-02-30',
      searchField: 'lastSignInAt',
    });
    expect(invalidDate.users).toEqual([]);
    const verified = await listAdminUsers({
      search: 'verif',
      searchField: 'access',
      sort: 'access',
    });
    expect(verified.users.length).toBeGreaterThan(0);
    expect(verified.users.every(({ verified }) => verified)).toBe(true);
  });

  it('invites, deactivates, restores, and permanently deletes only the target account', async () => {
    const actor = await UserModel.create({
      ...accountDetails,
      email: 'actor@example.test',
    });
    await createRootFolder(actor._id);
    const email = 'invitee@example.test';
    await inviteAccount(actor._id, email);
    const invite =
      vi
        .mocked(sendMail)
        .mock.lastCall?.[0].text.match(/invite=([a-f0-9]{64})/)?.[1] ?? '';
    await expect(
      getSignupInvitation('other@example.test', invite)
    ).rejects.toThrow('invalid or expired');
    await createAccount({ ...accountDetails, email, invitationCode: invite });
    await expect(getSignupInvitation(email, invite)).rejects.toThrow(
      'invalid or expired'
    );

    const user = await UserModel.findOne({ email }).orFail();
    expect(user.verified).toBe(true);
    expect(user.lastSignInAt).toBeInstanceOf(Date);
    await requestLifecycleCode(user, 'deactivate-account', choosePassword);
    const deactivationCode = sentCode();
    await expect(
      requestAccountDeletion(user, deactivationCode)
    ).rejects.toThrow('invalid or expired');
    await deactivateAccount(user, deactivationCode);
    await expect(
      loginUser({ email, password: choosePassword })
    ).resolves.toMatchObject({ deactivatedToken: expect.any(String) });
    const deactivated = await UserModel.findById(user._id).orFail();
    expect(deactivated.accountStatus).toBe('deactivated');
    expect(deactivated.accountStatusChangedAt).toBeInstanceOf(Date);
    expect(
      (await listAdminUsers({ status: 'deactivated', search: email })).users
    ).toEqual([
      expect.objectContaining({
        accountStatus: 'deactivated',
        accountStatusChangedAt: deactivated.accountStatusChangedAt,
      }),
    ]);
    await reactivateAccount(deactivated);

    const active = await UserModel.findById(user._id).orFail();
    expect(active.accountStatus).toBe('active');
    expect(active.accountStatusChangedAt!.getTime()).toBeGreaterThanOrEqual(
      deactivated.accountStatusChangedAt!.getTime()
    );
    await mongoose.connection
      .collection('Suhuf')
      .insertOne({ userId: active._id, title: 'My workbook' });
    await recordAppUsage(active._id, 'suhuf');
    await recordAppUsage(actor._id, 'suhuf');
    await requestLifecycleCode(active, 'delete-account', choosePassword);
    await requestAccountDeletion(active, sentCode());
    await expect(getAdminUser(active._id.toString())).resolves.toMatchObject({
      accountStatus: 'deleting',
      accountStatusChangedAt: expect.any(Date),
    });
    await expect(
      loginUser({ email, password: choosePassword })
    ).rejects.toThrow('being deleted');
    expect(await UserModel.exists({ _id: active._id })).toBeTruthy();
    await purgeAccountData(active._id);
    await purgeAccountData(active._id);
    expect(await UserModel.exists({ _id: active._id })).toBeNull();
    expect(await SessionModel.countDocuments({ userId: active._id })).toBe(0);
    expect(await AppUsage.countDocuments({ userId: active._id })).toBe(0);
    expect(await AppUsage.countDocuments({ userId: actor._id })).toBe(1);
    expect(await listAdminAudit(active._id)).toEqual([]);
    expect(await AccountInvitationModel.countDocuments({ email })).toBe(0);
    expect(
      await mongoose.connection
        .collection('Suhuf')
        .countDocuments({ userId: active._id })
    ).toBe(0);
    const rows = [];
    for await (const row of listOwnedExplorerData(active._id)) rows.push(row);
    expect(rows).toEqual([]);
    expect(await UserModel.exists({ _id: actor._id })).toBeTruthy();
  }, 15_000);

  it('verifies both backup and new primary email, then revokes older sessions', async () => {
    const oldEmail = 'primary@example.test';
    const backupEmail = 'backup@example.test';
    const address = 'new-primary@example.test';
    const user = await UserModel.create({
      ...accountDetails,
      email: oldEmail,
      verified: true,
    });
    await SessionModel.create({ userId: user._id });
    await requestBackupEmail(user, backupEmail, choosePassword);
    expect(vi.mocked(sendMail).mock.lastCall?.[0].to).toBe(backupEmail);
    await verifyBackupEmail(user, sentCode());
    await startEmailRecovery(oldEmail);
    const code = sentCode();
    const attempts = await Promise.allSettled([
      confirmBackupForRecovery(oldEmail, code),
      confirmBackupForRecovery(oldEmail, code),
    ]);
    const verified = attempts.filter((result) => result.status === 'fulfilled');
    expect(verified).toHaveLength(1);
    const [result] = verified;
    const ticket = result.value;
    await expect(confirmBackupForRecovery(oldEmail, code)).rejects.toThrow(
      'invalid or expired'
    );
    await requestNewPrimaryEmail(ticket, address);
    expect(vi.mocked(sendMail).mock.lastCall?.[0].to).toBe(address);
    const confirmation = sentCode();
    await replacePrimaryEmail(ticket, confirmation);
    expect(await UserModel.findById(user._id)).toMatchObject({
      email: address,
      backupEmail,
      verified: true,
    });
    expect(await SessionModel.countDocuments({ userId: user._id })).toBe(0);
    expect(vi.mocked(sendMail).mock.lastCall?.[0].to).toBe(oldEmail);
    await expect(replacePrimaryEmail(ticket, confirmation)).rejects.toThrow(
      'Start email recovery again'
    );
  }, 15_000);

  it('limits recovery attempts and allows a fresh code after the cooldown', async () => {
    const user = await UserModel.create({
      ...accountDetails,
      email: 'recovery-limits@example.test',
      backupEmail: 'recovery-limits-backup@example.test',
      verified: true,
    });
    const mail = vi.mocked(sendMail);
    const mailCount = mail.mock.calls.length;
    await startEmailRecovery('recovery-missing@example.test');
    expect(mail).toHaveBeenCalledTimes(mailCount);
    await startEmailRecovery(user.email);
    const code = sentCode();
    expect(code).toMatch(/^\d{6}$/);
    await startEmailRecovery(user.email);
    expect(mail).toHaveBeenCalledTimes(mailCount + 1);

    const wrongCode = code === '000000' ? '000001' : '000000';
    for (let attempt = 0; attempt < 5; attempt++) {
      await expect(
        confirmBackupForRecovery(user.email, wrongCode)
      ).rejects.toMatchObject({ statusCode: 400 });
    }
    await expect(
      confirmBackupForRecovery(user.email, code)
    ).rejects.toMatchObject({ statusCode: 400 });

    await AccountChallengeModel.updateOne(
      { userId: user._id, purpose: 'recover-account' },
      { $set: { retryAt: new Date(0) } }
    );
    await startEmailRecovery(user.email);
    expect(mail).toHaveBeenCalledTimes(mailCount + 2);
    await expect(
      confirmBackupForRecovery(user.email, sentCode())
    ).resolves.toEqual(expect.any(String));
  });

  it('invalidates an invitation after failed delivery and allows a retry', async () => {
    const actor = await UserModel.create({
      ...accountDetails,
      email: 'invite-retry-actor@example.test',
    });
    const email = 'invite-retry@example.test';
    const mail = vi.mocked(sendMail);
    const lastToken = () =>
      mail.mock.lastCall?.[0].text.match(/invite=([a-f0-9]{64})/)?.[1] ?? '';

    mail.mockRejectedValueOnce(new Error('Email provider unavailable'));
    await expect(inviteAccount(actor._id, email)).rejects.toThrow(
      'Email provider unavailable'
    );
    const expiredToken = lastToken();
    expect(expiredToken).toMatch(/^[a-f0-9]{64}$/);
    await expect(
      getSignupInvitation(email, expiredToken)
    ).rejects.toMatchObject({
      statusCode: 400,
    });

    await inviteAccount(actor._id, email);
    const token = lastToken();
    expect(token).not.toBe(expiredToken);
    await expect(getSignupInvitation(email, token)).resolves.toMatchObject({
      email,
    });
    await expect(inviteAccount(actor._id, email)).rejects.toMatchObject({
      statusCode: 409,
    });
    await expect(getSignupInvitation(email, token)).resolves.toMatchObject({
      email,
    });
  });

  it('suspends access, records the admin decision, and restores the prior state', async () => {
    const actor = await UserModel.create({
      ...accountDetails,
      email: 'support@example.test',
    });
    const user = await UserModel.create({
      ...accountDetails,
      email: 'suspension@example.test',
      verified: true,
      accountStatus: 'deactivated',
    });
    const reason = 'Account review requested';
    await expect(
      changeAdminAccountState(actor._id, user._id, {
        action: 'suspend',
        reason,
      })
    ).resolves.toEqual({ emailSent: true });
    await expect(
      loginUser({ email: user.email, password: choosePassword })
    ).rejects.toThrow('account is suspended');
    await expect(
      isCurrentSessionVersion(user._id, user.sessionVersion)
    ).resolves.toBe(false);
    expect(await listAdminAudit(user._id)).toContainEqual(
      expect.objectContaining({
        action: 'suspend',
        actorId: actor._id,
        reason,
        outcome: 'succeeded',
      })
    );
    expect(vi.mocked(sendMail).mock.lastCall?.[0]).toMatchObject({
      to: user.email,
      text: expect.stringContaining(reason),
    });
    await changeAdminAccountState(actor._id, user._id, { action: 'restore' });
    expect(await UserModel.findById(user._id)).toMatchObject({
      accountStatus: 'deactivated',
    });
  }, 15_000);
});
