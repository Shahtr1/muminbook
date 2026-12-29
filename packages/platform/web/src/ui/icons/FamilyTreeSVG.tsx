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
      viewBox="14 16 156 160"
    >
      <path d="M83 79h9c-10 16-15 37-9 55 6-4 10-8 13-13l6 3c-4 7-10 12-16 17 5 11 12 22 21 30H89c-12-14-18-31-19-51-6-5-11-11-14-18h6c2 4 5 8 9 11 1-13 5-25 12-34Z" />
      <path
        fillRule="evenodd"
        d="M77 22h28v28H77V22Zm6 6v16h16V28H83ZM35 67h36v36H35V67Zm7 7v22h22V74H42Zm90 15h18v18h-18V89Zm6 6v6h6v-6h-6Z"
      />
      <path
        fillRule="evenodd"
        opacity=".72"
        d="M49 40h22v21H49V40Zm6 6v9h10v-9H55Zm22 9h28v28H77V55Zm6 6v16h16V61H83Zm28-12h34v34h-34V49Zm7 7v20h20V56h-20ZM90 89h37v36H90V89Zm7 7v22h23V96H97Z"
      />
    </SVG>
  );
}
