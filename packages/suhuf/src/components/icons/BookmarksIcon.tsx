import type { ComponentProps } from 'react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';

/** Two offset bookmark ribbons for the reader's saved passage list. */
export function BookmarksIcon({
  dimensions = '1em',
  stacked = true,
  ...props
}: Pick<IconProps, 'dimensions'> &
  ComponentProps<'svg'> & { stacked?: boolean }) {
  return (
    <svg
      width={dimensions}
      height={dimensions}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      {stacked ? (
        <>
          <path d="M2 2a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v.5H5.5A2.5 2.5 0 0 0 3 5v7.3l-1 .6V2Z" />
          <path d="M5 5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v9.3a.5.5 0 0 1-.76.43L9.5 12.5l-3.74 2.23A.5.5 0 0 1 5 14.3V5Z" />
        </>
      ) : (
        <path d="M2.5 2.5A1.5 1.5 0 0 1 4 1h8a1.5 1.5 0 0 1 1.5 1.5v11.8a.6.6 0 0 1-.92.51L8 12l-4.58 2.81a.6.6 0 0 1-.92-.51V2.5Z" />
      )}
    </svg>
  );
}
