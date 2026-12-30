import type { IconProps } from './SVG';
import { SVG } from './SVG';

export function FamilyTreeSVG({
  active,
  activeColor,
  dimensions = '25px',
}: IconProps) {
  return (
    <SVG
      dimensions={dimensions}
      active={active}
      activeColor={activeColor}
      viewBox="10 12 46 46"
    >
      <path
        fillRule="evenodd"
        d="M25.7 27.7C19.1 30 15 36.2 15 43.5c0 7.9 5.8 13.2 14.6 13.2h9.2c7.3 0 11.9-5 11.9-12.2 0-5.8-3.1-10.2-8.3-12.6-.9-.4-1.3-1.3-.9-2.1 1-2.2 1.5-4.4 1.5-6.4 0-5.3-2.7-9.5-7.5-9.5-5.3 0-9.3 5.9-9.8 12a1.8 1.8 0 0 1 0 1.8Z M33 30a2 2 0 0 1 4 0v18.5l7-3.7a2 2 0 1 1 1.8 3.6L37 53v.8a2 2 0 0 1-4 0V43.5l-9-4.8a2 2 0 0 1 1.9-3.5l7.1 3.7V30Z"
      />
    </SVG>
  );
}
