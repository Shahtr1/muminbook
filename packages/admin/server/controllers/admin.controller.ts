import { OK } from '@muminbook/server/constants/http';
import { validateUserText } from '@muminbook/core';
import { getUserId } from '@muminbook/server/requestOwner';
import catchErrors from '@muminbook/server/utils/catchErrors';
import { Types } from 'mongoose';
import { z } from 'zod';
import { adminUserIdSchema } from '../schemas/admin-users.schema.js';
import { listAdminAudit } from '../services/admin-audit.service.js';
import {
  adminAccountStates,
  supportActions,
  type AdminOperations,
} from '../types.js';

export function createAdminUserHandlers(operations: AdminOperations) {
  return {
    list: catchErrors(async (req, res) => {
      res.status(OK).json(await operations.listUsers(req.query));
    }),
    get: catchErrors(async (req, res) => {
      res
        .status(OK)
        .json(await operations.getUser(adminUserIdSchema.parse(req.params.id)));
    }),
    supportAction: catchErrors(async (req, res) => {
      const targetId = new Types.ObjectId(
        adminUserIdSchema.parse(req.params.id)
      );
      const action = z.enum(supportActions).parse(req.params.action);
      await operations.performSupportAction(
        await getUserId(req),
        targetId,
        action
      );
      res.status(OK).json({ message: 'Account action completed' });
    }),
    audit: catchErrors(async (req, res) => {
      const targetId = new Types.ObjectId(
        adminUserIdSchema.parse(req.params.id)
      );
      res.status(OK).json(await listAdminAudit(targetId));
    }),
    accountState: catchErrors(async (req, res) => {
      const targetId = new Types.ObjectId(
        adminUserIdSchema.parse(req.params.id)
      );
      const action = z.enum(adminAccountStates).parse(req.params.action);
      const reasonSchema = z
        .string()
        .superRefine((value, context) => {
          if (action === 'restore' && value.trim() === '') return;
          const message = validateUserText(value, {
            label: 'Reason',
            maxLength: 500,
            multiline: true,
          });
          if (message) context.addIssue({ code: 'custom', message });
        })
        .transform((value) => value.trim())
        .pipe(
          z
            .string()
            .min(action === 'restore' ? 0 : 3)
            .max(500)
        );
      const { reason, password } = z
        .object({
          reason: action === 'restore' ? reasonSchema.optional() : reasonSchema,
          password:
            action === 'delete'
              ? z.string().min(6).max(255)
              : z.string().optional(),
          confirm: z.literal(true),
        })
        .parse(req.body);
      res.status(OK).json(
        await operations.changeAccountState(await getUserId(req), targetId, {
          action,
          reason,
          password,
        })
      );
    }),
  };
}
