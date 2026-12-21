import type { IconBaseProps } from 'react-icons';

export function TextSizeIcon({ size = 24, ...props }: IconBaseProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M2 19 8 5l6 14M4.5 13h7" />
      <path d="M16 7h6m-3-3v6M16 17h6" />
    </svg>
  );
}
