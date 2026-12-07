import { useEffect } from 'react';
import { useColorMode } from '@chakra-ui/react';
import { isNativeApp } from './platform';

export const appearanceKey = 'muminbook-appearance';
const darkPreference = '(prefers-color-scheme: dark)';

function savedAppearance() {
  const value = window.localStorage.getItem(appearanceKey);
  return value === 'dark' || value === 'light' ? value : undefined;
}

export const mobileColorModeManager = {
  type: 'localStorage' as const,
  get: () =>
    savedAppearance() ??
    (window.matchMedia(darkPreference).matches ? 'dark' : 'light'),
  // Chakra also sets the resolved system color. Persist only an explicit user choice.
  set: () => {},
};

export function useAppearance() {
  const { colorMode, setColorMode, toggleColorMode } = useColorMode();

  function toggleAppearance() {
    if (!isNativeApp) return toggleColorMode();
    const next = colorMode === 'dark' ? 'light' : 'dark';
    window.localStorage.setItem(appearanceKey, next);
    setColorMode(next);
  }

  function followDevice() {
    window.localStorage.removeItem(appearanceKey);
    setColorMode('system');
  }

  return { colorMode, toggleAppearance, followDevice };
}

export function MobileAppearanceListener() {
  const { setColorMode } = useColorMode();
  useEffect(() => {
    const device = window.matchMedia(darkPreference);
    function sync({ matches }) {
      if (!savedAppearance()) setColorMode(matches ? 'dark' : 'light');
    }
    device.addEventListener('change', sync);
    return () => device.removeEventListener('change', sync);
  }, [setColorMode]);
  return null;
}
