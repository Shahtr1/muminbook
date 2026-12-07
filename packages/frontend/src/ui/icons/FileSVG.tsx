import type { IconProps } from '@/ui/icons/SVG';
import { SVG } from '@/ui/icons/SVG';

export const FileSVG = ({
  active,
  activeColor,
  dimensions = '25px',
}: IconProps) => {
  return (
    <>
      <SVG
        dimensions={dimensions}
        active={active}
        activeColor={activeColor}
        viewBox="0 0 64 64"
      >
        <g>
          <polygon fill={activeColor} points="45,0.586 45,14 58.414,14 	" />
          <path
            fill={activeColor}
            d="M44,16c-0.553,0-1-0.447-1-1V0H7C4.789,0,3,1.789,3,4v56c0,2.211,1.789,4,4,4h48c2.211,0,4-1.789,4-4V16H44
		z M14,18h16c0.553,0,1,0.447,1,1s-0.447,1-1,1H14c-0.553,0-1-0.447-1-1S13.447,18,14,18z M48,51H14c-0.553,0-1-0.447-1-1
		s0.447-1,1-1h34c0.553,0,1,0.447,1,1S48.553,51,48,51z M48,45H14c-0.553,0-1-0.447-1-1s0.447-1,1-1h34c0.553,0,1,0.447,1,1
		S48.553,45,48,45z M48,39H14c-0.553,0-1-0.447-1-1s0.447-1,1-1h34c0.553,0,1,0.447,1,1S48.553,39,48,39z M48,33H14
		c-0.553,0-1-0.447-1-1s0.447-1,1-1h34c0.553,0,1,0.447,1,1S48.553,33,48,33z M48,27H14c-0.553,0-1-0.447-1-1s0.447-1,1-1h34
		c0.553,0,1,0.447,1,1S48.553,27,48,27z"
          />
        </g>
      </SVG>
    </>
  );
};
