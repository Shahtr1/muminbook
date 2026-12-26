import { Flex, Text } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export function AndroidMuminbookWordmark() {
  const { brand } = useSemanticColors();
  return (
    <Flex
      as="span"
      role="img"
      aria-label="Muminbook Logo"
      align="center"
      gap={1.5}
      color={brand.primary}
      fontSize="xl"
      fontWeight="medium"
      lineHeight="1"
    >
      <Flex
        as="span"
        boxSize="30px"
        align="center"
        justify="center"
        rounded="sm"
        bg={brand.solid}
        color="white"
        letterSpacing="tight"
      >
        mb
      </Flex>
      <Text as="span">muminbook</Text>
    </Flex>
  );
}
