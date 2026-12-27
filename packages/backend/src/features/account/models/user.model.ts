import mongoose from 'mongoose';
import { compareValue, hashValue } from '../../auth/bcrypt.js';
import GenderType from '../genderType.js';
import { PrimaryId } from '@muminbook/server/constants/ids';
import type {
  SadaWindowConfig,
  SadaPlaylist,
} from '../../windows/schemas/sada-window.schema.js';
import {
  appDashboardViews,
  appDashboardSortOrders,
  type AppsDashboardConfig,
} from '@muminbook/core';

export interface UserDocument extends mongoose.Document<PrimaryId> {
  firstname: string;
  lastname: string;
  dateOfBirth: Date;
  gender: GenderType;
  email: string;
  password: string;
  verified: boolean;
  sessionVersion?: string;
  storageWriteVersion?: number;
  accountStatus?: AccountStatus;
  accountStatusChangedAt?: Date;
  statusBeforeSuspension?: 'active' | 'deactivated';
  deletionRequestedAt?: Date;
  backupEmail?: string;
  lastSignInAt?: Date;
  sadaWindow?: Partial<SadaWindowConfig> & { playlists?: SadaPlaylist[] };
  appsDashboard?: Partial<AppsDashboardConfig>;
  favouriteBooks?: string[];
  createdAt: Date;
  updatedAt: Date;
  comparePassword(val: string): Promise<boolean>;
  omitPassword(): Omit<UserDocument, 'password'>;
}

export const accountStatuses = [
  'active',
  'suspended',
  'deactivated',
  'deleting',
] as const;
export type AccountStatus = (typeof accountStatuses)[number];

const userSchema = new mongoose.Schema<UserDocument>(
  {
    firstname: { type: String, required: true },
    lastname: { type: String, required: true },
    dateOfBirth: { type: Date, required: true },
    gender: {
      type: String,
      enum: Object.values(GenderType),
      required: true,
    },
    email: { type: String, unique: true, required: true },
    password: { type: String, required: true },
    verified: { type: Boolean, required: true, default: false },
    sessionVersion: { type: String },
    storageWriteVersion: { type: Number, select: false },
    accountStatus: { type: String, enum: accountStatuses },
    accountStatusChangedAt: { type: Date },
    statusBeforeSuspension: { type: String, enum: ['active', 'deactivated'] },
    deletionRequestedAt: { type: Date },
    backupEmail: { type: String },
    lastSignInAt: { type: Date },
    favouriteBooks: { type: [String], default: undefined, select: false },
    appsDashboard: {
      type: new mongoose.Schema(
        {
          view: { type: String, enum: [...appDashboardViews] },
          sort: { type: String, enum: [...appDashboardSortOrders] },
        },
        { _id: false }
      ),
    },
    sadaWindow: {
      type: new mongoose.Schema(
        {
          open: Boolean,
          instanceId: String,
          view: String,
          category: String,
          reciter: String,
          search: String,
          playlists: {
            type: [
              new mongoose.Schema(
                { id: String, title: String, trackIds: [String] },
                { _id: false }
              ),
            ],
            default: undefined,
          },
        },
        { _id: false }
      ),
      select: false,
    },
  },
  { timestamps: true }
);
userSchema.index({ accountStatus: 1, deletionRequestedAt: 1 });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  this.password = await hashValue(this.password);
});

userSchema.methods.comparePassword = async function (val: string) {
  return compareValue(val, this.password);
};

userSchema.methods.omitPassword = function () {
  const user = this.toObject();
  delete user.password;
  delete user.sessionVersion;
  delete user.storageWriteVersion;
  delete user.statusBeforeSuspension;
  delete user.deletionRequestedAt;
  delete user.sadaWindow;
  delete user.favouriteBooks;
  return user;
};

const UserModel = mongoose.model<UserDocument>('User', userSchema);
export default UserModel;
