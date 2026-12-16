import { useCallback, useState, type ReactNode } from 'react';
import {
  ActivityContext,
  ReportContext,
  emptyActivity,
} from './hooks/useWindowAudioActivity';

export function WindowAudioActivityProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [activity, setActivity] = useState(emptyActivity);
  const report = useCallback((sessionId: string, change: 1 | -1) => {
    setActivity((current) => {
      const next = new Map(current);
      const count = (current.get(sessionId) ?? 0) + change;
      if (count > 0) next.set(sessionId, count);
      else next.delete(sessionId);
      return next;
    });
  }, []);

  return (
    <ReportContext.Provider value={report}>
      <ActivityContext.Provider value={activity}>
        {children}
      </ActivityContext.Provider>
    </ReportContext.Provider>
  );
}
