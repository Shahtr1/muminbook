import { useContext } from 'react';
import { AppearanceContext } from '../appearanceContext';

export function useColorMode() {
  const appearance = useContext(AppearanceContext);
  if (!appearance) throw new Error('Missing AppearanceProvider');
  const { colorMode, preference, setColorMode } = appearance;
  return {
    colorMode,
    preference,
    setColorMode,
    toggleColorMode: () =>
      setColorMode(colorMode === 'light' ? 'dark' : 'light'),
  };
}

export function useColorModeValue<T, U>(light: T, dark: U) {
  return useColorMode().colorMode === 'dark' ? dark : light;
}
