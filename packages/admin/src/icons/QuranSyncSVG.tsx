import { SVG, type IconProps } from '@muminbook/web/ui/icons/SVG';

export function QuranSyncSVG({ dimensions = '25px', ...props }: IconProps) {
  return (
    <SVG dimensions={dimensions} viewBox="0 0 24 24" {...props}>
      <path d="M20.5 3.5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 1 1 0-2h2.25a7 7 0 0 0-12.42 2.03 1 1 0 0 1-1.91-.59A9 9 0 0 1 19.5 7.47V4.5a1 1 0 0 1 1-1Z" />
      <path d="M3.5 20.5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1h5a1 1 0 1 1 0 2H6.25a7 7 0 0 0 12.42-2.03 1 1 0 0 1 1.91.59A9 9 0 0 1 4.5 16.53v2.97a1 1 0 0 1-1 1Z" />
    </SVG>
  );
}
