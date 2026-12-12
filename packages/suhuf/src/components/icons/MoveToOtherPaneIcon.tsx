import type { IconBaseProps } from 'react-icons';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';

export function MoveToOtherPaneIcon({
  size = 16,
  dimensions,
  ...props
}: IconBaseProps & Pick<IconProps, 'dimensions'>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={dimensions ?? size}
      height={dimensions ?? size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M12 4v4m0 8v4M7 12h10m-3-3 3 3-3 3" />
    </svg>
  );
}
