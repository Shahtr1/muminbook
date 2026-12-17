import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppUsage } from '../../windows/models/app-usage.model.js';
import { appUsageSchema } from '../../windows/schemas/app-usage.schema.js';
import {
  dayMs,
  recordAppUsage,
} from '../../windows/services/app-usage.service.js';
import UserModel from '../models/user.model.js';
import { getAppAnalytics } from '../services/account-analytics.service.js';

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;

it('accepts registered apps and rejects extra data', () => {
  expect(appUsageSchema.parse({ app: 'explorer' })).toEqual({
    app: 'explorer',
  });
  expect(appUsageSchema.safeParse({ app: 'unknown' }).success).toBe(false);
  expect(
    appUsageSchema.safeParse({ app: 'suhuf', workspace: 'private' }).success
  ).toBe(false);
});

describe.skipIf(!mongoUri)('SuperBoard Analytics against MongoDB', () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri!, {
      dbName: `muminbook_analytics_test_${randomUUID().replace(/-/g, '')}`,
    });
    await AppUsage.init();
  }, 45_000);

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('returns zero counts and distinct accounts per app over 30 UTC days', async () => {
    const now = new Date();
    const daysAgo = (days: number) => new Date(now.getTime() - days * dayMs);
    const account1 = new mongoose.Types.ObjectId();
    const account2 = new mongoose.Types.ObjectId();

    const empty = await getAppAnalytics(now);
    expect(empty.accounts.total).toBe(0);
    expect(empty.appUsage).toEqual({ explorer: 0, sada: 0, suhuf: 0 });
    expect(empty.registrations).toHaveLength(8);
    expect(empty.registrations.every(({ count }) => count === 0)).toBe(true);

    await UserModel.collection.insertMany([
      {
        _id: account1,
        email: 'recent@example.test',
        createdAt: now,
        verified: true,
        lastSignInAt: daysAgo(1),
      },
      {
        _id: account2,
        email: 'previous@example.test',
        createdAt: daysAgo(30.5),
        verified: false,
      },
    ]);
    await Promise.all([
      recordAppUsage(account1, 'suhuf', now),
      recordAppUsage(account1, 'suhuf', now),
      recordAppUsage(account1, 'suhuf', daysAgo(1)),
      recordAppUsage(account2, 'suhuf', daysAgo(29)),
      recordAppUsage(account1, 'sada', now),
      recordAppUsage(account2, 'explorer', daysAgo(30)),
    ]);

    const summary = await getAppAnalytics(now);
    expect(summary.accounts).toEqual({
      total: 2,
      verified: 1,
      createdLast30Days: 1,
      createdPrevious30Days: 1,
      signedInLast30Days: 1,
    });
    expect(summary.registrations[summary.registrations.length - 1]?.count).toBe(
      1
    );
    expect(
      summary.registrations.reduce((total, { count }) => total + count, 0)
    ).toBe(2);
    expect(summary.appUsage).toEqual({ explorer: 0, sada: 1, suhuf: 2 });
    expect(
      await AppUsage.countDocuments({ userId: account1, app: 'suhuf' })
    ).toBe(2);
  });
});
