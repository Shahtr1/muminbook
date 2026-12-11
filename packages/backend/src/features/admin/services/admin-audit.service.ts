import type { PrimaryId } from '@muminbook/server/constants/ids';
import AdminAuditModel from '../models/admin-audit.model.js';

type AuditAction = {
  actorId: PrimaryId;
  targetId?: PrimaryId;
  action: string;
  reason?: string;
};

export async function auditAdminAction<T>(
  entry: AuditAction,
  perform: (auditId: PrimaryId) => Promise<T>
) {
  const record = new AdminAuditModel({ ...entry, outcome: 'pending' });
  await record.save();
  async function recordOutcome(outcome: 'succeeded' | 'failed') {
    try {
      await AdminAuditModel.updateOne(
        { _id: record._id },
        { $set: { outcome } }
      );
    } catch {
      // Preserve the original result when the pending record needs reconciliation.
      console.error(
        'Could not finalize admin audit entry',
        record._id.toString()
      );
    }
  }

  let result: T;
  try {
    result = await perform(record._id);
  } catch (error) {
    await recordOutcome('failed');
    throw error;
  }
  await recordOutcome('succeeded');
  return result;
}

export function listAdminAudit(targetId: PrimaryId) {
  return AdminAuditModel.find({ targetId: { $eq: targetId } })
    .sort({ createdAt: -1, _id: -1 })
    .limit(50)
    .lean();
}
