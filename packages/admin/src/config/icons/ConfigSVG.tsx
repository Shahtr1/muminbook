import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { SVG } from '@muminbook/web/ui/icons/SVG';

export function ConfigSVG({
  dimensions = '25px',
  active,
  activeColor,
}: IconProps) {
  return (
    <SVG
      dimensions={dimensions}
      active={active}
      activeColor={activeColor}
      viewBox="0 0 24 24"
    >
      <path d="M3 6h3v2H3zM12 6h9v2h-9zM3 16h9v2H3zM18 16h3v2h-3z" />
      <path
        fillRule="evenodd"
        d="M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM15 13a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"
      />
    </SVG>
  );
}
