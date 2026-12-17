import { analyticsApps, type AnalyticsApp } from '@muminbook/core';
import { z } from 'zod';

export const appUsageSchema = z.strictObject({
  app: z.enum(Object.keys(analyticsApps) as AnalyticsApp[]),
});
