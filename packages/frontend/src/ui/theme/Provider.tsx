import { ChakraProvider } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { AppearanceProvider } from '@/app/platform/ColorMode';
import system from './system';

export function DesignProvider({ children }: { children: ReactNode }) {
  return (
    <ChakraProvider value={system}>
      <AppearanceProvider>{children}</AppearanceProvider>
    </ChakraProvider>
  );
}
