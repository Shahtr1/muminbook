import { SVG, type IconProps } from '@muminbook/web/ui/icons/SVG';

export function AppsIcon(props: IconProps) {
  return (
    <SVG dimensions="25px" viewBox="0 0 48 48" {...props}>
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <rect
        x="28"
        y="4"
        width="17"
        height="17"
        rx="4"
        transform="rotate(45 36.5 12.5)"
      />
      <rect x="3" y="25" width="18" height="18" rx="4" />
      <rect x="25" y="25" width="18" height="18" rx="4" />
    </SVG>
  );
}
