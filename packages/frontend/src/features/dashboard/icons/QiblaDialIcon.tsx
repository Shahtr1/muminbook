export function QiblaDialIcon({ dimensions }: { dimensions: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      width={dimensions}
      height={dimensions}
      aria-hidden="true"
    >
      <circle
        cx="20"
        cy="20"
        r="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="1 3.2"
        strokeLinecap="round"
      />
      <path
        d="M20 5v4m0 22v4M5 20h4m22 0h4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="m27 13-4.2 9.8L13 27l4.2-9.8Z" fill="currentColor" />
      <circle cx="20" cy="20" r="1.4" fill="var(--qibla-shortcut-surface)" />
    </svg>
  );
}
