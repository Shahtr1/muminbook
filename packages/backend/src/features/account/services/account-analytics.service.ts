import type { AppAnalyticsSummary } from '@muminbook/core';
import UserModel from '../models/user.model.js';
import {
  dayMs,
  summarizeAppUsage,
} from '../../windows/services/app-usage.service.js';

export async function getAppAnalytics(
  now = new Date()
): Promise<AppAnalyticsSummary> {
  const currentStart = new Date(now.getTime() - 30 * dayMs);
  const previousStart = new Date(now.getTime() - 60 * dayMs);
  const monday = new Date(Math.floor(now.getTime() / dayMs) * dayMs);
  const daysFromMonday = (monday.getUTCDay() + 6) % 7;
  monday.setUTCDate(monday.getUTCDate() - daysFromMonday);
  const weeks = Array.from(
    { length: 8 },
    (_, index) => new Date(monday.getTime() - (7 - index) * 7 * dayMs)
  );

  const [totals, registrations, appUsage] = await Promise.all([
    UserModel.aggregate<AppAnalyticsSummary['accounts']>([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          verified: { $sum: { $cond: [{ $eq: ['$verified', true] }, 1, 0] } },
          createdLast30Days: {
            $sum: { $cond: [{ $gte: ['$createdAt', currentStart] }, 1, 0] },
          },
          createdPrevious30Days: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ['$createdAt', previousStart] },
                    { $lt: ['$createdAt', currentStart] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          signedInLast30Days: {
            $sum: { $cond: [{ $gte: ['$lastSignInAt', currentStart] }, 1, 0] },
          },
        },
      },
      { $project: { _id: 0 } },
    ]),
    UserModel.aggregate<{ _id: Date; count: number }>([
      { $match: { createdAt: { $gte: weeks[0], $lte: now } } },
      {
        $group: {
          _id: {
            $dateTrunc: {
              date: '$createdAt',
              unit: 'week',
              startOfWeek: 'monday',
            },
          },
          count: { $sum: 1 },
        },
      },
    ]),
    summarizeAppUsage(now),
  ]);
  const counts = new Map(
    registrations.map(({ _id, count }) => [_id.getTime(), count])
  );

  return {
    accounts: totals[0] ?? {
      total: 0,
      verified: 0,
      createdLast30Days: 0,
      createdPrevious30Days: 0,
      signedInLast30Days: 0,
    },
    registrations: weeks.map((week) => ({
      weekOf: week.toISOString().slice(0, 10),
      count: counts.get(week.getTime()) ?? 0,
    })),
    appUsage,
  };
}
