import { createContext, useContext, useLayoutEffect } from 'react';

export const emptyActivity: ReadonlyMap<string, number> = new Map();
export const ActivityContext = createContext(emptyActivity);
export const ReportContext = createContext<
  ((sessionId: string, change: 1 | -1) => void) | undefined
>(undefined);

export function useWindowAudioActivity() {
  return useContext(ActivityContext);
}

/** Pass the window's registered session ID while this media is playing audibly. */
export function useReportWindowAudio(sessionId?: string) {
  const report = useContext(ReportContext);
  useLayoutEffect(() => {
    if (!report || !sessionId) return;
    report(sessionId, 1);
    return () => report(sessionId, -1);
  }, [report, sessionId]);
}
