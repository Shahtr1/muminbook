import { ChakraProvider } from '@chakra-ui/react';
import { useEffect, type ReactNode } from 'react';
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
  useEffect(() => {
    const root = document.documentElement;
    // Menus restore focus programmatically, which can match :focus-visible after a click.
    const onPointerDown = () => root.setAttribute('data-pointer-input', '');
    const onKeyDown = () => root.removeAttribute('data-pointer-input');
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
      root.removeAttribute('data-pointer-input');
    };
  }, []);

  return (
    <ChakraProvider value={system}>
      <AppearanceProvider native={native}>{children}</AppearanceProvider>
    </ChakraProvider>
  );
}
