import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { SVG } from '@muminbook/web/ui/icons/SVG';

export function SidebarRightIcon({
  active,
  activeColor,
  dimensions = '20px',
}: IconProps) {
  return (
    <SVG
      dimensions={dimensions}
      active={active}
      activeColor={activeColor}
      viewBox="0 0 24 24"
    >
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="2"
        fill="none"
        stroke={activeColor}
      />
      <path
        d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4Z"
        fill={active ? activeColor : 'none'}
        stroke={activeColor}
      />
    </SVG>
  );
}
