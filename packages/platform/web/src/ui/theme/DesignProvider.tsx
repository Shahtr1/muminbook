import { ChakraProvider } from '@chakra-ui/react';
import { useEffect, type ReactNode } from 'react';
import { AppearanceProvider } from './appearance/AppearanceProvider';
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
    const onKeyDown = (event: KeyboardEvent) => {
      const insideOverlay =
        event.target instanceof Element &&
        event.target.closest(
          '[data-part="content"]:is([data-scope="menu"], [data-scope="popover"])'
        );

      // Closing a pointer-opened overlay or typing in it does not start tab navigation.
      if (event.key === 'Escape' || (insideOverlay && event.key !== 'Tab')) {
        return;
      }
      root.removeAttribute('data-pointer-input');
    };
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
