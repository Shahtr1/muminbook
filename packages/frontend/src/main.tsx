import { configureWebTransport } from '@muminbook/web/transport';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppRoot } from './app/bootstrap/AppRoot';
import { configureAndroidDocumentExport } from './app/platform/android/androidDocuments';
import { isAndroidApp } from './app/platform/platform';
import { prepareAndroidWidgetNavigation } from './app/platform/android/hooks/useAndroidWidgetNavigation';
import API from './lib/api/apiClient';

configureWebTransport(API);

if (isAndroidApp) configureAndroidDocumentExport();

function renderApp() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AppRoot />
    </StrictMode>
  );
}

if (isAndroidApp) void prepareAndroidWidgetNavigation().finally(renderApp);
else renderApp();
