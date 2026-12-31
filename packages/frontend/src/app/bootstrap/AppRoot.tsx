import { DesignProvider } from '@muminbook/web/ui/theme/DesignProvider';
import { DefaultLoadingIconContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { ToastRegion } from '@muminbook/web/ui/toast/toast';
import { QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { RingingAppearanceSync } from '@/features/prayers/RingingAppearanceSync';
import queryClient from '@/lib/api/queryClient';
import App from '../App';
import { AndroidLoadingMark, MuminbookMark } from '../icons/MuminbookMark';
import { GuardedNavigation } from '../navigation/GuardedNavigation';
import { isAndroidApp, isNativeApp } from '../platform/platform';

const LocalQueryDevtools = import.meta.env.LOCAL_QUERY_DEVTOOLS
  ? lazy(() => import('./LocalQueryDevtools'))
  : null;

export function AppRoot() {
  return (
    <DesignProvider native={isNativeApp}>
      <RingingAppearanceSync />
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <GuardedNavigation>
            <DefaultLoadingIconContext.Provider
              value={isAndroidApp ? AndroidLoadingMark : MuminbookMark}
            >
              <App />
            </DefaultLoadingIconContext.Provider>
            {LocalQueryDevtools && (
              <Suspense fallback={null}>
                <LocalQueryDevtools />
              </Suspense>
            )}
          </GuardedNavigation>
        </BrowserRouter>
      </QueryClientProvider>
      <ToastRegion />
    </DesignProvider>
  );
}
