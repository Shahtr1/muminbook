import { useState } from 'react';
import {
  Box,
  Button,
  HStack,
  Icon,
  IconButton,
  Stack,
  Text,
  useColorModeValue,
} from '@chakra-ui/react';
import {
  FiChevronLeft,
  FiChevronRight,
  FiPause,
  FiPlay,
  FiRepeat,
  FiTrash2,
} from 'react-icons/fi';
import { Prayers } from './prayers.js';

const modes = [
  { id: 'azan', label: 'Azan', setting: 'azanSound' },
  { id: 'phone', label: 'Phone sound', setting: 'phoneSound' },
];

export function PrayerSoundSetting({
  state,
  busy,
  save,
  run,
  importSound,
  togglePreview,
}) {
  const { settings, sounds, previewingSound } = state;
  const [modeIndex, setModeIndex] = useState(0);
  const mode = modes[modeIndex];
  const choices = sounds.filter(
    ({ group }) =>
      group === mode.id || (mode.id === 'azan' && group === 'imported')
  );
  const current =
    choices.find(({ id }) => id === settings[mode.setting]) ?? choices[0];
  const surface = useColorModeValue('white', 'gray.800');
  const border = useColorModeValue('blackAlpha.200', 'whiteAlpha.200');

  function cycleMode() {
    if (previewingSound) togglePreview(previewingSound);
    setModeIndex((modeIndex + 1) % modes.length);
  }

  function stepSound(offset) {
    const index = choices.indexOf(current);
    const sound = choices[(index + offset + choices.length) % choices.length];
    save({ [mode.setting]: sound.id });
  }

  const playing = current?.id === previewingSound;

  return (
    <Stack
      spacing={0}
      bg={surface}
      borderWidth="1px"
      borderColor={border}
      rounded="xl"
    >
      <Button
        variant="ghost"
        justifyContent="space-between"
        minH="54px"
        rightIcon={<Icon as={FiRepeat} />}
        isDisabled={busy}
        onClick={cycleMode}
      >
        <Text>Reminder sound</Text>
        <Text ml="auto" fontSize="sm" aria-live="polite">
          {mode.label}
        </Text>
      </Button>
      {current && (
        <HStack borderTopWidth="1px" borderColor={border} spacing={0} px={1}>
          <IconButton
            aria-label="Previous sound"
            icon={<FiChevronLeft />}
            variant="ghost"
            minW="44px"
            minH="44px"
            isDisabled={busy || choices.length < 2}
            onClick={() => stepSound(-1)}
          />
          <Box flex="1" minW={0} textAlign="center">
            <Text fontSize="sm" aria-live="polite">
              {current.label}
            </Text>
          </Box>
          <IconButton
            aria-label="Next sound"
            icon={<FiChevronRight />}
            variant="ghost"
            minW="44px"
            minH="44px"
            isDisabled={busy || choices.length < 2}
            onClick={() => stepSound(1)}
          />
          <IconButton
            aria-label={playing ? 'Stop preview' : 'Preview sound'}
            icon={playing ? <FiPause /> : <FiPlay />}
            variant="ghost"
            minW="44px"
            minH="44px"
            isDisabled={busy}
            onClick={() => togglePreview(current.id)}
          />
          {current.group === 'imported' && (
            <IconButton
              aria-label={`Remove ${current.label}`}
              icon={<FiTrash2 />}
              variant="ghost"
              minW="44px"
              minH="44px"
              isDisabled={busy}
              onClick={() => run(() => Prayers.deleteSound({ id: current.id }))}
            />
          )}
        </HStack>
      )}
      {mode.id === 'azan' && (
        <Button
          alignSelf="end"
          variant="ghost"
          size="sm"
          minH="44px"
          isDisabled={busy}
          onClick={importSound}
        >
          Import sound
        </Button>
      )}
    </Stack>
  );
}
