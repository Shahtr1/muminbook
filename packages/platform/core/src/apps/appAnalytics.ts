export const analyticsApps = {
  explorer: 'Explorer',
  sada: 'Sada',
  suhuf: 'Suhuf',
} as const;

export type AnalyticsApp = keyof typeof analyticsApps;

export interface AppAnalyticsSummary {
  accounts: {
    total: number;
    verified: number;
    createdLast30Days: number;
    createdPrevious30Days: number;
    signedInLast30Days: number;
  };
  registrations: { weekOf: string; count: number }[];
  appUsage: Record<AnalyticsApp, number>;
}
