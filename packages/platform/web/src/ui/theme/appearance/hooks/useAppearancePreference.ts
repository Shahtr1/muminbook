import { useEffect, useState } from 'react';
import type { Appearance, ColorMode } from '../appearanceContext';

const webKey = 'chakra-ui-color-mode';
export const appearanceKey = 'muminbook-appearance';
const darkPreference = '(prefers-color-scheme: dark)';

function getInitialPreference(native: boolean): Appearance {
  const stored = window.localStorage.getItem(native ? appearanceKey : webKey);
  if (stored === 'dark' || stored === 'light') return stored;
  return native ? 'system' : 'light';
}

function getDeviceMode(): ColorMode {
  return window.matchMedia?.(darkPreference).matches ? 'dark' : 'light';
}

export function useAppearancePreference(native: boolean) {
  const [preference, setPreference] = useState(() =>
    getInitialPreference(native)
  );
  const [systemMode, setSystemMode] = useState(getDeviceMode);
  const colorMode = preference === 'system' ? systemMode : preference;

  useEffect(() => {
    if (!native) return;
    const query = window.matchMedia?.(darkPreference);
    if (!query) return;
    function update({ matches }: { matches: boolean }) {
      setSystemMode(matches ? 'dark' : 'light');
    }
    update(query);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [native]);

  function setColorMode(mode: Appearance) {
    const key = native ? appearanceKey : webKey;
    if (mode === 'system') {
      window.localStorage.removeItem(key);
      setSystemMode(getDeviceMode());
    } else {
      window.localStorage.setItem(key, mode);
    }
    setPreference(mode);
  }

  return { colorMode, preference, setColorMode };
}
