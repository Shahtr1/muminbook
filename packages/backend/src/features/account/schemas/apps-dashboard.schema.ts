import { z } from 'zod';
import { appDashboardViews, appDashboardSortOrders } from '@muminbook/core';

export const appsDashboardSchema = z
  .strictObject({
    view: z.enum(appDashboardViews).optional(),
    sort: z.enum(appDashboardSortOrders).optional(),
  })
  .refine((patch) => patch.view !== undefined || patch.sort !== undefined);
