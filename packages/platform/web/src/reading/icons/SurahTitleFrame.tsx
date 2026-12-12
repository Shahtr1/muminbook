import { useId } from 'react';

export function SurahTitleFrame() {
  const id = useId();
  return (
    <svg
      viewBox="0 0 384 72"
      preserveAspectRatio="none"
      fill="none"
      style={{ display: 'block', width: '100%', height: '100%' }}
      aria-hidden="true"
    >
      <defs>
        <g id={id + '-crown'}>
          <path
            d="M170 12h4c2-4 5-5 9-4m18 0c4-1 7 0 9 4h4
        M190 12c-3-5-6-8-9-6-2 2 0 5 5 6
        m8 0c3-5 6-8 9-6 2 2 0 5-5 6
        m-6 0c-1-3-3.4-5-3.4-7.3a3.4 3.4 0 0 1 6.8 0c0 2.3-2.4 4.3-3.4 7.3Z
        M178.5 12c-1.5-1.4-3.8-1-4.8.4m31.8-.4c1.5-1.4 3.8-1 4.8.4"
          />
          <path
            d="M173 17c5 0 8 1.7 11.5 3.8 2.4 1.5 4.8.3 7.5-2.1 2.7 2.4 5.1 3.6 7.5 2.1C203 18.7 206 17 211 17"
            strokeWidth=".65"
          />
          <path d="M192 19v3m-1.8-1.6h3.6" strokeWidth=".65" />
        </g>
        <g id={id + '-finial'}>
          <path d="M29 30c3 3 5 4.3 8.5 6-3.5 1.7-5.5 3-8.5 6-.2-2.8-2-4.4-4-6 2-1.6 3.8-3.2 4-6Z" />
          <path
            d="M34.5 29c3 2 3.2 4.3 8 7-4.8 2.7-5 5-8 7m4.8-14c2.3 1.3 3.5 3 4.6 4.6m-4.6 9.4c2.3-1.3 3.5-3 4.6-4.6"
            strokeWidth=".55"
          />
          <path
            d="M29.1 36 31 34.1 32.9 36 31 37.9Z"
            fill="currentColor"
            stroke="none"
          />
        </g>
        <g id={id + '-beads'} fill="currentColor" stroke="none">
          <circle cx="128" cy="12" r=".7" />
          <circle cx="134" cy="12" r="1.05" />
          <path d="M141 9.55 143.45 12 141 14.45 138.55 12Z" />
          <circle cx="148" cy="12" r="1.05" />
          <circle cx="154" cy="12" r=".7" />
        </g>
      </defs>
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path
          strokeWidth="1.15"
          d="M124 12H42c-5.8 0-9.5 2.6-11.4 7-5.8.5-9.3 3.5-10.5 7.9-3.9 2-4.7 6.7-8.2 9.1 3.5 2.4 4.3 7.1 8.2 9.1 1.2 4.4 4.7 7.4 10.5 7.9 1.9 4.4 5.6 7 11.4 7h82m136-48h82c5.8 0 9.5 2.6 11.4 7 5.8.5 9.3 3.5 10.5 7.9 3.9 2 4.7 6.7 8.2 9.1-3.5 2.4-4.3 7.1-8.2 9.1-1.2 4.4-4.7 7.4-10.5 7.9-1.9 4.4-5.6 7-11.4 7h-82M158 12h12m44 0h12M158 60h12m44 0h12"
        />
        <path
          strokeWidth=".6"
          d="M173 16H43c-5.5 0-8.7 2.9-9.8 6.5-5.6.2-8.7 2.8-10 7.2-2.8 1.7-3.9 4.7-5.8 6.3 1.9 1.6 3 4.6 5.8 6.3 1.3 4.4 4.4 7 10 7.2 1.1 3.6 4.3 6.5 9.8 6.5h130m38-40h130c5.5 0 8.7 2.9 9.8 6.5 5.6.2 8.7 2.8 10 7.2 2.8 1.7 3.9 4.7 5.8 6.3-1.9 1.6-3 4.6-5.8 6.3-1.3 4.4-4.4 7-10 7.2-1.1 3.6-4.3 6.5-9.8 6.5H211"
        />
        <use href={'#' + id + '-crown'} strokeWidth=".9" />
        <use
          href={'#' + id + '-crown'}
          strokeWidth=".9"
          transform="translate(0 72) scale(1 -1)"
        />
        <use href={'#' + id + '-finial'} strokeWidth=".8" />
        <use
          href={'#' + id + '-finial'}
          strokeWidth=".8"
          transform="translate(384 0) scale(-1 1)"
        />
        <use href={'#' + id + '-beads'} />
        <use href={'#' + id + '-beads'} transform="translate(102 0)" />
        <use href={'#' + id + '-beads'} transform="translate(0 48)" />
        <use href={'#' + id + '-beads'} transform="translate(102 48)" />
      </g>
    </svg>
  );
}
