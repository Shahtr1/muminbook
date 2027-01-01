export const appDashboardViews = ['large', 'compact'] as const;
export const appDashboardSortOrders = [
  'default',
  'name-asc',
  'name-desc',
] as const;

export interface AppsDashboardConfig {
  view: (typeof appDashboardViews)[number];
  sort: (typeof appDashboardSortOrders)[number];
}

export const defaultAppsDashboard: AppsDashboardConfig = {
  view: 'large',
  sort: 'default',
};
