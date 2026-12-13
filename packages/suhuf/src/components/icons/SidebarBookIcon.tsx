import { chakra } from '@chakra-ui/react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { suhufColors } from '../../suhufColors';

export function SidebarBookIcon({ active, dimensions = '16px' }: IconProps) {
  return (
    <chakra.svg
      aria-hidden="true"
      data-book-state={active ? 'open' : 'closed'}
      boxSize={dimensions}
      viewBox="0 0 24 24"
      fill="none"
      css={{
        '--suhuf-book-page': {
          base: suhufColors.frame.light,
          _dark: suhufColors.frame.dark,
        },
      }}
    >
      {active ? (
        <>
          <path
            d="M2.75 4.5 10 7.1c.7.25 1.4.75 2 1.4.6-.65 1.3-1.15 2-1.4l7.25-2.6v14.1L14 21.15c-.8.28-1.5.7-2 1.1-.5-.4-1.2-.82-2-1.1L2.75 18.6V4.5Z"
            fill="currentColor"
          />
          <path
            d="M12 8.5V21M12 7.5 6 2.5v2M12 7.5l6-5v2"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 9.4v11.5"
            stroke="var(--suhuf-book-page, Canvas)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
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
        </>
      )}
    </chakra.svg>
  );
}
