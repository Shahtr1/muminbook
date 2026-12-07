import type { IconProps } from '@/ui/icons/SVG';
import { SVG } from '@/ui/icons/SVG';

export const SidebarBottomSVG = ({
  active,
  activeColor,
  dimensions = '20px',
}: IconProps) => {
  return (
    <SVG
      dimensions={dimensions}
      active={active}
      activeColor={activeColor}
      viewBox="0 0 24 24"
    >
      <rect
        fill="none"
        height="18"
        rx="2"
        ry="2"
        stroke={activeColor}
        strokeWidth="1"
        width="18"
        x="3"
        y="3"
      />
      <rect
        fill={active ? activeColor : 'none'}
        height="6"
        rx="2"
        ry="2"
        stroke={activeColor}
        strokeWidth="1"
        width="18"
        x="3"
        y="15"
      />
    </SVG>
  );
};
