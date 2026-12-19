import { chakra } from '@chakra-ui/react';
import { suhufColors } from '../../suhufColors';

export function LibraryHeadingIcon() {
  return (
    <chakra.svg
      aria-hidden="true"
      boxSize="13px"
      viewBox="0 0 24 24"
      fill="none"
      css={{
        '--suhuf-book-page': {
          base: suhufColors.frame.light,
          _dark: suhufColors.frame.dark,
        },
      }}
    >
      <path
        d="M4.25 6.75 17 2l2.75 1.6v14.3L7 22.5l-2.75-1.65V6.75Z"
        fill="currentColor"
      />
      <path
        d="M7 21.2V8.2l11.4-4.3M5.6 7.2l11.45-4.3"
        stroke="var(--suhuf-book-page, Canvas)"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </chakra.svg>
  );
}
