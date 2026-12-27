import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { BrowserRouter } from 'react-router-dom';
import { GuardedNavigation } from './app/navigation/GuardedNavigation';
import { QueryClientProvider } from '@tanstack/react-query';
import queryClient from './lib/api/queryClient';
import { ToastRegion } from '@muminbook/web/ui/toast/toast';
import { DesignProvider } from '@muminbook/web/ui/theme/Provider';
import { configureWebTransport } from '@muminbook/web/transport';
import API from './lib/api/apiClient';
import { isAndroidApp, isNativeApp } from './app/platform/platform';
import { DefaultLoadingIconContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { AndroidLoadingMark, MuminbookMark } from './app/icons/MuminbookMark';
import { configureNativeDocumentExport } from '@muminbook/web/files/documentExport';
import { androidDocuments } from './app/platform/androidDocuments';
import { androidDownloadNotification } from './app/platform/androidDownloadNotifications';
import { prepareAndroidWidgetNavigation } from './app/platform/useAndroidWidgetNavigation';
import { RingingAppearanceSync } from './features/prayers/RingingAppearanceSync';

configureWebTransport(API);
if (isAndroidApp)
  configureNativeDocumentExport({
    async saveText(options) {
      const notification = androidDownloadNotification(
        'document-export',
        options.name
      );
      await notification.requestPermission();
      try {
        notification.progress();
        const { saved } = await androidDocuments.saveText(options);
        notification.finish(
          saved,
          saved ? 'Download complete' : 'Download canceled'
        );
      } catch (error) {
        notification.finish(false);
        throw error;
      }
    },
    printPdf: (options) => androidDocuments.printPdf(options),
  });

const LocalQueryDevtools = import.meta.env.LOCAL_QUERY_DEVTOOLS
  ? lazy(() => import('./app/LocalQueryDevtools'))
  : null;

function renderApp() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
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
    </StrictMode>
  );
}

if (isAndroidApp) void prepareAndroidWidgetNavigation().finally(renderApp);
else renderApp();
