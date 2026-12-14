import { Flex, Text } from '@chakra-ui/react';
import { PlayerMark } from '../icons/PlayerMark';
import { playerName } from '../playerName';

export function PlayerWindowBrand() {
  return (
    <Flex as="span" align="center" gap="2">
      <PlayerMark dimensions="28px" />
      <Text as="span" hideBelow="sm" fontSize="sm" fontWeight="semibold">
        {playerName}
      </Text>
    </Flex>
  );
}
