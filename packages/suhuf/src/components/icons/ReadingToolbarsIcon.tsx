import type { IconBaseProps } from 'react-icons';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';

export function ReadingToolbarsIcon({
  size = 20,
  dimensions,
  active = true,
  activeColor,
  monochrome,
  ...props
}: IconBaseProps &
  Pick<IconProps, 'dimensions' | 'active' | 'activeColor'> & {
    monochrome?: boolean;
  }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={dimensions ?? size}
      height={dimensions ?? size}
      fill="none"
      stroke={
        active && !monochrome ? (activeColor ?? 'currentColor') : 'currentColor'
      }
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect x="2.5" y="4" width="19" height="16" rx="2" />
      <path d="M7 4v16m10-16v16M10 9h4m-4 3h4m-4 3h3" />
    </svg>
  );
}
