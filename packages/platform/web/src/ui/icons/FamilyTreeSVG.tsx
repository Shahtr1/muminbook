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
      viewBox="0 0 24 24"
    >
      <path d="M12 1.5C14.4 3.1 15 6.3 12 8.8 9 6.3 9.6 3.1 12 1.5ZM4.2 3.8c3.5.1 5.4 2 5.1 5.2-3.3.2-5.2-1.7-5.1-5.2Zm15.6 0c.1 3.5-1.8 5.4-5.1 5.2-.3-3.2 1.6-5.1 5.1-5.2ZM1.5 10.5c3.2-1.3 5.8-.4 6.8 2.6-2.9 1.4-5.4.5-6.8-2.6Zm21 0c-1.4 3.1-3.9 4-6.8 2.6 1-3 3.6-3.9 6.8-2.6Z" />
      <path d="M10.9 10.1a1.1 1.1 0 0 1 2.2 0v3.5a9 9 0 0 0 3.2-2.9l1.5 1.1a10.6 10.6 0 0 1-4.7 4v1.7c0 2 1.4 2.6 3.9 3.2a.9.9 0 0 1-.4 1.8c-2.1-.4-3.7-1.2-4.6-2.4-.9 1.2-2.5 2-4.6 2.4a.9.9 0 0 1-.4-1.8c2.5-.6 3.9-1.2 3.9-3.2v-1.7a10.6 10.6 0 0 1-4.7-4l1.5-1.1a9 9 0 0 0 3.2 2.9v-3.5Z" />
    </SVG>
  );
}
