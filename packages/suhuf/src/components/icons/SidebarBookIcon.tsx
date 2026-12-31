import { chakra, Flex } from '@chakra-ui/react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { suhufActiveAccent } from '../../suhufColors';

export function SidebarBookIcon({ active, dimensions = '16px' }: IconProps) {
  const { icon, surface, border } = useSemanticColors();
  return (
    <Flex
      as="span"
      aria-hidden="true"
      align="center"
      justify="center"
      boxSize="30px"
      borderRadius="md"
      borderWidth="1px"
      borderInlineStartWidth={active ? '2px' : undefined}
      borderColor={border.subtle}
      borderInlineStartColor={active ? suhufActiveAccent : undefined}
      bg={surface.content}
    >
      <chakra.svg
        aria-hidden="true"
        data-book-state={active ? 'open' : 'closed'}
        boxSize={dimensions}
        viewBox="0 0 24 24"
        fill="currentColor"
        color={active ? icon.active : icon.default}
        _groupHover={{ color: icon.active }}
      >
        {active ? (
          <path
            fillRule="evenodd"
            d="M1 4.65h2V2.5c3.2-.37 6.2.35 9 1.9 2.8-1.55 5.8-2.27 9-1.9v2.15h2v16.8c-3.7-.54-7.25.02-11 1.45-3.75-1.43-7.3-1.99-11-1.45V4.65ZM4.2 3.63v15c2.47-.08 4.72.44 7.05 1.51V5.31C8.96 4.1 6.6 3.53 4.2 3.63Zm15.6 0c-2.4-.1-4.76.47-7.05 1.68v14.83c2.33-1.07 4.58-1.59 7.05-1.51v-15Z"
          />
        ) : (
          <>
            <path
              fillRule="evenodd"
              d="M5.4 1.5h14.1v17H5.55c-.7 0-1.43.24-2.05.7V3.4c0-1.05.85-1.9 1.9-1.9Zm1.8 5a.8.8 0 0 0 0 1.6h8.7a.8.8 0 0 0 0-1.6H7.2Zm0 3.65a.8.8 0 0 0 0 1.6h8.7a.8.8 0 0 0 0-1.6H7.2Z"
            />
            <path d="M5.7 20.1h12.9v2.4H5.7a1.2 1.2 0 1 1 0-2.4Z" />
          </>
        )}
      </chakra.svg>
    </Flex>
  );
}
