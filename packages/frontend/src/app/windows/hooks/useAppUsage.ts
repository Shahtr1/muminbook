import { useEffect, useRef } from 'react';
import type { AnalyticsApp } from '@muminbook/core';
import { postInBackground } from '@/lib/api/apiClient';

export function useAppUsage(userId?: string, app?: AnalyticsApp) {
  const session = useRef<
    | { controller: AbortController; day: string; sent: Set<AnalyticsApp> }
    | undefined
  >(undefined);
  useEffect(() => {
    const controller = new AbortController();
    session.current = { controller, day: '', sent: new Set() };
    return () => controller.abort();
  }, [userId]);

  useEffect(() => {
    if (!userId || !app) return;
    const track = () => {
      const current = session.current;
      if (!current || document.visibilityState !== 'visible') return;
      const day = new Date().toISOString().slice(0, 10);
      if (current.day !== day) {
        current.day = day;
        current.sent = new Set();
      }
      const sent = current.sent;
      if (sent.has(app)) return;
      sent.add(app);
      // Try again on the next foreground entry if this request fails.
      void postInBackground(
        '/windows/usage',
        { app },
        current.controller.signal
      ).catch(() => sent.delete(app));
    };
    track();
    document.addEventListener('visibilitychange', track);
    return () => document.removeEventListener('visibilitychange', track);
  }, [userId, app]);
}
