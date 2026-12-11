import { ChakraProvider } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { AppearanceProvider } from './ColorMode';
import system from './system';
import './fonts.css';

export function DesignProvider({
  children,
  native,
}: {
  children: ReactNode;
  native?: boolean;
}) {
  return (
    <ChakraProvider value={system}>
      <AppearanceProvider native={native}>{children}</AppearanceProvider>
    </ChakraProvider>
  );
}
