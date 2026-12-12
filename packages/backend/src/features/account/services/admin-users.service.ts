import { Types, type PipelineStage, type QueryFilter } from 'mongoose';
import { NOT_FOUND } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import type { z } from 'zod';
import UserModel, {
  accountStatuses,
  type UserDocument,
} from '../models/user.model.js';
import SessionModel from '../models/session.model.js';
import UserRoleModel from '../../auth/models/user-role.model.js';
import RoleModel, { type RoleDocument } from '../../auth/models/role.model.js';
import {
  adminUserIdSchema,
  createAdminUsersQuerySchema,
} from '@muminbook/admin-server';
import RoleType from '../../auth/roleType.js';

export const adminUsersQuerySchema = createAdminUsersQuerySchema(
  Object.values(RoleType),
  accountStatuses
);

const pageSize = 25;
const accountFields = {
  firstname: 1,
  lastname: 1,
  email: 1,
  verified: 1,
  createdAt: 1,
  lastSignInAt: 1,
  accountStatus: 1,
  accountStatusChangedAt: 1,
  deletionRequestedAt: 1,
} as const;

function withAccountStatus<
  T extends Pick<
    UserDocument,
    | 'accountStatus'
    | 'accountStatusChangedAt'
    | 'deletionRequestedAt'
    | 'createdAt'
  >,
>(user: T) {
  const {
    accountStatus,
    accountStatusChangedAt,
    deletionRequestedAt,
    ...account
  } = user;
  return {
    ...account,
    accountStatus: accountStatus ?? 'active',
    accountStatusChangedAt:
      accountStatusChangedAt ??
      (accountStatus === 'deleting'
        ? deletionRequestedAt
        : accountStatus == null
          ? account.createdAt
          : undefined),
  };
}

const includeRoles: PipelineStage[] = [
  {
    $lookup: {
      from: UserRoleModel.collection.name,
      localField: '_id',
      foreignField: 'userId',
      as: 'assignments',
    },
  },
  {
    $lookup: {
      from: RoleModel.collection.name,
      localField: 'assignments.roleId',
      foreignField: '_id',
      as: 'roles',
    },
  },
];

export async function listAdminUsers(
  query: z.infer<typeof adminUsersQuerySchema>
) {
  const filter: QueryFilter<UserDocument> = {};
  if (query.verification) filter.verified = query.verification === 'verified';
  if (query.status) {
    filter.accountStatus =
      query.status === 'active' ? { $in: ['active', null] } : query.status;
  }
  if (query.search) {
    const prefix = (value: string) =>
      new RegExp(`^${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
    const search = prefix(query.search);
    filter.$or = [
      { firstname: search },
      { lastname: search },
      { email: search },
    ];
    const [first, ...remaining] = query.search.split(/\s+/);
    if (remaining.length) {
      filter.$or.push({
        firstname: prefix(first),
        lastname: prefix(remaining.join(' ')),
      });
    }
    if (adminUserIdSchema.safeParse(query.search).success) {
      filter.$or.push({ _id: new Types.ObjectId(query.search) });
    }
  }

  const page = query.page ?? 1;
  const users = await UserModel.aggregate<
    Pick<UserDocument, keyof typeof accountFields | '_id'> & { roles: string[] }
  >([
    { $match: filter },
    { $sort: { createdAt: -1, _id: -1 } },
    ...(query.role
      ? [...includeRoles, { $match: { 'roles.type': { $eq: query.role } } }]
      : []),
    { $skip: (page - 1) * pageSize },
    { $limit: pageSize + 1 },
    ...(query.role ? [] : includeRoles),
    {
      $project: {
        ...accountFields,
        roles: '$roles.type',
      },
    },
  ]);
  return {
    users: users.slice(0, pageSize).map(withAccountStatus),
    page,
    hasNextPage: users.length > pageSize,
  };
}

export async function getAdminUser(id: string) {
  const user = await UserModel.findById(id, {
    ...accountFields,
    sessionVersion: 1,
    dateOfBirth: 1,
    gender: 1,
  }).lean();
  appAssert(user, NOT_FOUND, 'User not found');
  const { sessionVersion, ...account } = user;
  const [assignments, sessions] = await Promise.all([
    UserRoleModel.find({ userId: user._id }).populate<{
      roleId: RoleDocument | null;
    }>('roleId', 'type'),
    SessionModel.find(
      {
        userId: user._id,
        sessionVersion: sessionVersion ?? null,
        expiresAt: { $gt: new Date() },
      },
      { userAgent: 1, createdAt: 1, expiresAt: 1 }
    )
      .sort({ createdAt: -1 })
      .lean(),
  ]);
  return {
    ...withAccountStatus(account),
    roles: assignments.flatMap(({ roleId }) => (roleId ? [roleId.type] : [])),
    sessions,
  };
}
