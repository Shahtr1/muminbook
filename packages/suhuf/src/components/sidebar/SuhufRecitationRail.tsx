import { Stack } from '@chakra-ui/react';
import { useSuhufRecitationPlayer } from '../../recitation/SuhufRecitationContext';

export function SuhufRecitationRail() {
  const player = useSuhufRecitationPlayer();

  return (
    <Stack align="center" gap="1" w="full" minW={0} data-suhuf-recitation="">
      {player?.widget}
    </Stack>
  );
}
