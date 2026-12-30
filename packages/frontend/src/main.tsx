import { configureWebTransport } from '@muminbook/web/transport';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppRoot } from './app/AppRoot';
import { configureAndroidDocumentExport } from './app/platform/androidDocuments';
import { isAndroidApp } from './app/platform/platform';
import { prepareAndroidWidgetNavigation } from './app/platform/useAndroidWidgetNavigation';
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
