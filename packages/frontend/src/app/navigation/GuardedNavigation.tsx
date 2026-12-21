import { useContext, useEffect, useMemo, type ReactNode } from 'react';
import { UNSAFE_NavigationContext } from 'react-router-dom';
import {
  installNavigationInterruptionGuard,
  runAfterInterruption,
} from '@muminbook/web/navigation/interruptionGuard';

export function GuardedNavigation({ children }: { children: ReactNode }) {
  const context = useContext(UNSAFE_NavigationContext);
  const value = useMemo(
    () => ({
      ...context,
      navigator: {
        ...context.navigator,
        push: (...args: Parameters<typeof context.navigator.push>) =>
          runAfterInterruption(() => context.navigator.push(...args)),
        replace: (...args: Parameters<typeof context.navigator.replace>) =>
          runAfterInterruption(() => context.navigator.replace(...args)),
      },
    }),
    [context]
  );
  useEffect(installNavigationInterruptionGuard, []);
  return (
    <UNSAFE_NavigationContext.Provider value={value}>
      {children}
    </UNSAFE_NavigationContext.Provider>
  );
}
