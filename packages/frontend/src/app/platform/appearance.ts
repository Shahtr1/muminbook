import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';

export function useAppearance() {
  const { colorMode, setColorMode, toggleColorMode } = useColorMode();

  return {
    colorMode,
    toggleAppearance: toggleColorMode,
    followDevice: () => setColorMode('system'),
  };
}
