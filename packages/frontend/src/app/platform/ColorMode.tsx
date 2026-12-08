import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react';
import { isNativeApp } from './platform';

type ColorMode = 'light' | 'dark';
type Appearance = ColorMode | 'system';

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

const AppearanceContext = createContext<{
  colorMode: ColorMode;
  setColorMode: (appearance: Appearance) => void;
} | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState(() =>
    getInitialPreference(isNativeApp)
  );
  const [systemMode, setSystemMode] = useState(getDeviceMode);
  const colorMode = preference === 'system' ? systemMode : preference;

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', colorMode === 'dark');
    root.classList.toggle('light', colorMode === 'light');
    root.style.colorScheme = colorMode;
  }, [colorMode]);

  useEffect(() => {
    if (!isNativeApp) return;
    const query = window.matchMedia?.(darkPreference);
    if (!query) return;
    function update({ matches }: { matches: boolean }) {
      setSystemMode(matches ? 'dark' : 'light');
    }
    update(query);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  function setColorMode(mode: Appearance) {
    const key = isNativeApp ? appearanceKey : webKey;
    if (mode === 'system') {
      window.localStorage.removeItem(key);
      setSystemMode(getDeviceMode());
    } else {
      window.localStorage.setItem(key, mode);
    }
    setPreference(mode);
  }

  return (
    <AppearanceContext.Provider value={{ colorMode, setColorMode }}>
      {children}
    </AppearanceContext.Provider>
  );
}

export function useColorMode() {
  const appearance = useContext(AppearanceContext);
  if (!appearance) throw new Error('Missing AppearanceProvider');
  const { colorMode, setColorMode } = appearance;
  return {
    colorMode,
    setColorMode,
    toggleColorMode: () =>
      setColorMode(colorMode === 'light' ? 'dark' : 'light'),
  };
}

export function useColorModeValue<T, U>(light: T, dark: U) {
  return useColorMode().colorMode === 'dark' ? dark : light;
}
