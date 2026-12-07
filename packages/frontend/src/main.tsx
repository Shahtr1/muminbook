import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './app/App';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import queryClient from './lib/api/queryClient';
import { ChakraProvider, ColorModeScript } from '@chakra-ui/react';
import theme from './ui/theme/index';
import { HelmetProvider } from 'react-helmet-async';
import { WindowNavbarProvider } from '@/features/suhuf/components/windows/WindowNavbarContext';
import './features/suhuf/split.css';
import { ModalProvider } from '@/ui/modals/ModalContext';
import { isNativeApp } from '@/app/platform/platform';
import {
  appearanceKey,
  mobileColorModeManager,
  MobileAppearanceListener,
} from '@/app/platform/appearance';

const LocalQueryDevtools = import.meta.env.LOCAL_QUERY_DEVTOOLS
  ? lazy(() => import('./app/LocalQueryDevtools'))
  : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ChakraProvider
      theme={theme}
      colorModeManager={isNativeApp ? mobileColorModeManager : undefined}
    >
      <ColorModeScript
        initialColorMode={
          isNativeApp ? 'system' : theme.config.initialColorMode
        }
        storageKey={isNativeApp ? appearanceKey : undefined}
      />
      {isNativeApp && <MobileAppearanceListener />}
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <HelmetProvider>
            <ModalProvider>
              <WindowNavbarProvider>
                <App />
              </WindowNavbarProvider>
            </ModalProvider>
          </HelmetProvider>
          {LocalQueryDevtools && (
            <Suspense fallback={null}>
              <LocalQueryDevtools />
            </Suspense>
          )}
        </BrowserRouter>
      </QueryClientProvider>
    </ChakraProvider>
  </StrictMode>
);
