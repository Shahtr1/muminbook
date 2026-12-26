import type { IconProps } from '@muminbook/web/ui/icons/SVG';

/** Two offset bookmark ribbons for the reader's saved passage list. */
export function BookmarksIcon({
  dimensions = '1em',
  stacked = true,
}: IconProps & { stacked?: boolean }) {
  return (
    <svg
      width={dimensions}
      height={dimensions}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {stacked ? (
        <>
          <path d="M6.5 3.5h6a.8.8 0 0 1 .8.8v9.3l-3.8-2.2-3.8 2.2V4.3a.8.8 0 0 1 .8-.8Z" />
          <path d="M3 12.5V2.7a.8.8 0 0 1 .8-.8h7.3" />
        </>
      ) : (
        <path d="M4 1.5h8a1 1 0 0 1 1 1v11.8l-5-2.9-5 2.9V2.5a1 1 0 0 1 1-1Z" />
      )}
    </svg>
  );
}
