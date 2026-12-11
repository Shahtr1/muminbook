import type { IconProps } from '@muminbook/web/ui/icons/SVG';

export function PrayerLantern({
  dimensions = '36px',
}: Pick<IconProps, 'dimensions'>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 112 144"
      width={dimensions}
      height={dimensions}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M58 2a10 10 0 1 0 6 14A8 8 0 0 1 58 2Z" />
      <path d="M56 19c-4 8-26 17-26 30 0 6 2 10 5 14l-1 6c-3 2-4 4-4 8h52c0-4-1-6-4-8l-1-6c3-4 5-8 5-14 0-13-22-22-26-30Z" />
      <path
        fillRule="evenodd"
        d="M31 79h50v51H31Zm13 6c-3 5-10 6-10 12v17c0 5 7 6 10 11 3-5 10-6 10-11V97c0-6-7-7-10-12Zm24 0c-3 5-10 6-10 12v17c0 5 7 6 10 11 3-5 10-6 10-11V97c0-6-7-7-10-12Z"
      />
      <rect x="24" y="132" width="64" height="10" rx="2" />
      <path
        d="m4 80 18 10M2 101h20M4 122l18-10m86-32L90 90m20 11H90m18 21-18-10"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
