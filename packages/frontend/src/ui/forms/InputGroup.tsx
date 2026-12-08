import { Box, Flex, type BoxProps, type FlexProps } from '@chakra-ui/react';

import { forwardRef } from 'react';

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
  return (
    <Flex
      align="center"
      height={10}
      whiteSpace="nowrap"
      px={4}
      bg="gray.100"
      borderWidth="1px"
      borderStartWidth={0}
      borderEndRadius="md"
      {...props}
    />
  );
}
