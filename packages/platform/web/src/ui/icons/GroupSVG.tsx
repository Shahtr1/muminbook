import { SVG, type IconProps } from './SVG';

export function GroupSVG({ dimensions = '25px', ...props }: IconProps) {
  return (
    <SVG viewBox="0 0 24 24" dimensions={dimensions} {...props}>
      <circle cx="12" cy="7.5" r="3" />
      <circle cx="4.6" cy="8.6" r="2.3" />
      <circle cx="19.4" cy="8.6" r="2.3" />
      <path d="M6.4 17.8a5.6 5.6 0 0 1 11.2 0v1.4a.8.8 0 0 1-.8.8H7.2a.8.8 0 0 1-.8-.8v-1.4Z" />
      <path d="M1 16a3.6 3.6 0 0 1 5.5-3.06 7.1 7.1 0 0 0-1.6 4.5H1.8a.8.8 0 0 1-.8-.8V16Zm22 0a3.6 3.6 0 0 0-5.5-3.06 7.1 7.1 0 0 1 1.6 4.5h3.1a.8.8 0 0 0 .8-.8V16Z" />
    </SVG>
  );
}
