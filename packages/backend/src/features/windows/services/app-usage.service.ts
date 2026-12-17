import { analyticsApps, type AnalyticsApp } from '@muminbook/core';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { AppUsage } from '../models/app-usage.model.js';

export const dayMs = 24 * 60 * 60 * 1000;

export async function recordAppUsage(
  userId: PrimaryId,
  app: AnalyticsApp,
  now = new Date()
) {
  const day = new Date(Math.floor(now.getTime() / dayMs) * dayMs);
  const key = { userId, app, day };
  try {
    await AppUsage.updateOne(
      { userId: { $eq: userId }, app: { $eq: app }, day: { $eq: day } },
      { $setOnInsert: key },
      { upsert: true }
    );
  } catch (error) {
    // A concurrent upsert can win the unique key before this write finishes.
    if ((error as { code?: number }).code !== 11000) throw error;
  }
}

export async function summarizeAppUsage(now: Date) {
  const today = Math.floor(now.getTime() / dayMs) * dayMs;
  const from = new Date(today - 29 * dayMs);
  const rows = await AppUsage.aggregate<{ _id: AnalyticsApp; count: number }>([
    { $match: { day: { $gte: from, $lte: new Date(today) } } },
    { $group: { _id: { app: '$app', userId: '$userId' } } },
    { $group: { _id: '$_id.app', count: { $sum: 1 } } },
  ]);
  const counts = new Map(rows.map(({ _id, count }) => [_id, count]));
  return Object.fromEntries(
    (Object.keys(analyticsApps) as AnalyticsApp[]).map((app) => [
      app,
      counts.get(app) ?? 0,
    ])
  ) as Record<AnalyticsApp, number>;
}
