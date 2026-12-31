import { useLayoutEffect, type ReactNode } from 'react';
import { AppearanceContext } from './appearanceContext';
import { useAppearancePreference } from './hooks/useAppearancePreference';

export function AppearanceProvider({
  children,
  native = false,
}: {
  children: ReactNode;
  native?: boolean;
}) {
  const appearance = useAppearancePreference(native);
  const { colorMode } = appearance;

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', colorMode === 'dark');
    root.classList.toggle('light', colorMode === 'light');
    root.style.colorScheme = colorMode;
  }, [colorMode]);

  return (
    <AppearanceContext.Provider value={appearance}>
      {children}
    </AppearanceContext.Provider>
  );
}
