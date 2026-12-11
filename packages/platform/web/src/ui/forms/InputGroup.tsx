import { Box, Flex, type BoxProps, type FlexProps } from '@chakra-ui/react';

import { forwardRef } from 'react';
import { useSemanticColors } from '../theme/hooks/useSemanticColors';

export const InputGroup = forwardRef<
  HTMLDivElement,
  BoxProps & { size?: string | Record<string, string> }
>(function InputGroup({ size: _, ...props }, ref) {
  return (
    <Box display="flex" position="relative" width="100%" ref={ref} {...props} />
  );
});

export function InputLeftElement(props: FlexProps) {
  return (
    <Flex
      position="absolute"
      insetStart={0}
      top={0}
      width={10}
      height={10}
      align="center"
      justify="center"
      zIndex={1}
      {...props}
    />
  );
}

export function InputRightElement(props: FlexProps) {
  return (
    <Flex
      position="absolute"
      insetEnd={0}
      top={0}
      width={10}
      height={10}
      align="center"
      justify="center"
      zIndex={1}
      {...props}
    />
  );
}

export function InputRightAddon(props: FlexProps) {
  const { surface, text } = useSemanticColors();

  return (
    <Flex
      align="center"
      height={10}
      whiteSpace="nowrap"
      px={4}
      bg={surface.subtle}
      color={text.primary}
      borderWidth="1px"
      borderStartWidth={0}
      borderEndRadius="md"
      {...props}
    />
  );
}
