import { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AdminAuditModel from '../models/admin-audit.model.js';
import { auditAdminAction } from '../services/admin-audit.service.js';

describe('admin audit', () => {
  const entry = {
    actorId: new Types.ObjectId(),
    targetId: new Types.ObjectId(),
    action: 'send-password-reset',
  };
  afterEach(() => vi.restoreAllMocks());

  it('records failures and preserves the error from the action', async () => {
    const record = new AdminAuditModel(entry);
    const save = vi
      .spyOn(AdminAuditModel.prototype, 'save')
      .mockResolvedValueOnce(record);
    const update = vi
      .spyOn(AdminAuditModel, 'updateOne')
      .mockResolvedValueOnce({
        acknowledged: true,
        modifiedCount: 1,
        matchedCount: 1,
        upsertedCount: 0,
        upsertedId: null,
      });
    const error = new Error('Provider unavailable');

    await expect(
      auditAdminAction(entry, async () => {
        throw error;
      })
    ).rejects.toThrow(error);
    const pending = save.mock.instances[0];
    expect(pending).toMatchObject({ ...entry, outcome: 'pending' });
    expect(update).toHaveBeenCalledWith(
      { _id: pending._id },
      { $set: { outcome: 'failed' } }
    );
  });

  it('performs no action unless its audit entry has been persisted', async () => {
    vi.spyOn(AdminAuditModel.prototype, 'save').mockRejectedValueOnce(
      new Error('Audit store unavailable')
    );
    const action = vi.fn();

    await expect(auditAdminAction(entry, action)).rejects.toThrow(
      'Audit store unavailable'
    );
    expect(action).not.toHaveBeenCalled();
  });
});
