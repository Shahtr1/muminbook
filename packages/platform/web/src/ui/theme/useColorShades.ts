import { useMemo } from 'react';

function blendToward(hex: string, target: number, weight: number) {
  const rgb = Number.parseInt(hex.replace('#', ''), 16);
  const channels = [rgb >> 16, (rgb >> 8) & 0xff, rgb & 0xff];
  const blended = channels.map((channel) =>
    Math.round(channel + (target - channel) * weight)
      .toString(16)
      .padStart(2, '0')
  );

  return `#${blended.join('')}`;
}

export const useColorShades = (color: string | undefined, isDark: boolean) => {
  return useMemo(() => {
    if (!color) return null;

    return {
      light: blendToward(color, 255, isDark ? 0.04 : 0.08),
      base: color,
      dark: blendToward(color, 0, 0.18),
    };
  }, [color, isDark]);
};
