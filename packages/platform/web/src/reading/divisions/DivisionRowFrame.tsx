import { chakra, Flex } from '@chakra-ui/react';
import type { MouseEventHandler, ReactNode } from 'react';
import type { RowComponentProps } from 'react-window';

export const divisionRowHeight = {
  twoLine: { base: 50, md: 64 },
  singleLine: { base: 36, md: 48 },
};

export function DivisionRowFrame({
  style,
  ariaAttributes,
  isSelected,
  onClick,
  borderColor,
  hoverColor,
  activeColor,
  singleLine = false,
  children,
}: Pick<RowComponentProps, 'style' | 'ariaAttributes'> & {
  isSelected: boolean;
  onClick: MouseEventHandler<HTMLButtonElement>;
  borderColor: string;
  hoverColor: string;
  activeColor: string;
  singleLine?: boolean;
  children: ReactNode;
}) {
  return (
    <div style={style} {...ariaAttributes}>
      <Flex
        w="full"
        h={{ base: singleLine ? 'full' : 'auto', md: 'full' }}
        borderBottomWidth="1px"
        borderColor={borderColor}
        py={1}
      >
        <chakra.button
          type="button"
          aria-current={isSelected || undefined}
          display="flex"
          cursor="pointer"
          w="full"
          minW={0}
          _hover={{ bg: isSelected ? activeColor : hoverColor }}
          bg={isSelected ? activeColor : 'transparent'}
          borderRadius="sm"
          flexDirection={singleLine ? 'row' : 'column'}
          alignItems={singleLine ? 'center' : 'stretch'}
          justifyContent={{
            base: singleLine ? 'space-between' : 'normal',
            md: singleLine ? 'space-between' : 'center',
          }}
          px={{ base: 1, md: 2 }}
          py={1}
          gap={{ base: singleLine ? 2 : 0, md: singleLine ? 2 : 1 }}
          onClick={onClick}
        >
          {children}
        </chakra.button>
      </Flex>
    </div>
  );
}
