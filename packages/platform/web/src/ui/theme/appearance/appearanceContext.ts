import { createContext } from 'react';

export type ColorMode = 'light' | 'dark';
export type Appearance = ColorMode | 'system';

export const AppearanceContext = createContext<{
  colorMode: ColorMode;
  preference: Appearance;
  setColorMode: (appearance: Appearance) => void;
} | null>(null);
