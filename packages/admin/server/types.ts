import type { PrimaryId } from '@muminbook/server/constants/ids';
import type { AppAnalyticsSummary } from '@muminbook/core';

export const supportActions = [
  'send-verification',
  'send-password-reset',
  'revoke-sessions',
] as const;
export const adminAccountStates = ['suspend', 'restore', 'delete'] as const;

export type AdminSupportAction = (typeof supportActions)[number];
export type AdminAccountState = (typeof adminAccountStates)[number];

export interface AdminOperations {
  getAppAnalytics(): Promise<AppAnalyticsSummary>;
  listUsers(query: unknown): Promise<unknown>;
  getUser(id: string): Promise<unknown>;
  performSupportAction(
    actorId: PrimaryId,
    targetId: PrimaryId,
    action: AdminSupportAction
  ): Promise<unknown>;
  changeAccountState(
    actorId: PrimaryId,
    targetId: PrimaryId,
    params: { action: AdminAccountState; reason?: string; password?: string }
  ): Promise<unknown>;
  listInvitations(): Promise<{ expiresAt: Date; acceptedAt?: Date | null }[]>;
  inviteAccount(actorId: PrimaryId, email: string): Promise<unknown>;
}
