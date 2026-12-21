import { useEffect } from 'react';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import { isAndroidApp } from '@/app/platform/platform';
import { Prayers } from './prayers';

export function RingingAppearanceSync() {
  const { preference } = useColorMode();

  useEffect(() => {
    if (isAndroidApp) {
      Prayers.setRingingAppearance({ mode: preference }).catch(() => {});
    }
  }, [preference]);

  return null;
}
