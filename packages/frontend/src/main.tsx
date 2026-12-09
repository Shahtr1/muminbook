import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import queryClient from './lib/api/queryClient';
import './features/suhuf/split.css';
import './ui/theme/fonts.css';
import { ToastRegion } from '@/ui/toast/toast';
import { ModalProvider } from '@/ui/modals/ModalProvider';
import { DesignProvider } from '@/ui/theme/Provider';

const LocalQueryDevtools = import.meta.env.LOCAL_QUERY_DEVTOOLS
  ? lazy(() => import('./app/LocalQueryDevtools'))
  : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DesignProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ModalProvider>
            <App />
          </ModalProvider>
          {LocalQueryDevtools && (
            <Suspense fallback={null}>
              <LocalQueryDevtools />
            </Suspense>
          )}
        </BrowserRouter>
      </QueryClientProvider>
      <ToastRegion />
    </DesignProvider>
  </StrictMode>
);
