import { Flex, Text } from '@chakra-ui/react';
import { SadaMark } from '../icons/SadaMark';
import { sadaName } from '../sadaName';

export function SadaWindowBrand() {
  return (
    <Flex as="span" align="center" gap="2">
      <SadaMark dimensions="28px" />
      <Text as="span" hideBelow="sm" fontSize="sm" fontWeight="semibold">
        {sadaName}
      </Text>
    </Flex>
  );
}
