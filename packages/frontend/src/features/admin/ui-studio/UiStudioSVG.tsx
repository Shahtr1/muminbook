import { SVG, type IconProps } from '@/ui/icons/SVG';

export function UiStudioSVG({ dimensions = '25px', ...props }: IconProps) {
  return (
    <SVG viewBox="0 0 24 24" dimensions={dimensions} {...props}>
      <path d="M11.33 2.42a1.5 1.5 0 0 1 1.34 0l8.74 4.37a.8.8 0 0 1 0 1.42l-8.74 4.37a1.5 1.5 0 0 1-1.34 0L2.59 8.21a.8.8 0 0 1 0-1.42l8.74-4.37Z" />
      <path d="M2.21 11.17a1 1 0 0 1 1.34-.45L12 14.94l8.45-4.22a1 1 0 1 1 .9 1.79l-8.9 4.45a1 1 0 0 1-.9 0l-8.9-4.45a1 1 0 0 1-.44-1.34Z" />
      <path d="M2.21 15.67a1 1 0 0 1 1.34-.45L12 19.44l8.45-4.22a1 1 0 0 1 .9 1.79l-8.9 4.45a1 1 0 0 1-.9 0l-8.9-4.45a1 1 0 0 1-.44-1.34Z" />
    </SVG>
  );
}
