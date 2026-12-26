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
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {stacked ? (
        <>
          <path d="M9 5.5h8.5a1 1 0 0 1 1 1V20l-5.25-3-5.25 3V6.5a1 1 0 0 1 1-1Z" />
          <path d="M5.5 17.5V4.75a1 1 0 0 1 1-1H15" />
        </>
      ) : (
        <path d="M7 3.75h10a1 1 0 0 1 1 1V21l-6-3.5L6 21V4.75a1 1 0 0 1 1-1Z" />
      )}
    </svg>
  );
}
