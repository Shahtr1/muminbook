import { useState } from 'react';
import { TrashSVG } from '@muminbook/web/ui/icons/TrashSVG';
import { useColorModeValue } from '@muminbook/web/ui/theme/ColorMode';
import {
  Box,
  Button,
  HStack,
  Icon,
  IconButton,
  Stack,
  Text,
} from '@chakra-ui/react';
import {
  FiChevronLeft,
  FiChevronRight,
  FiPause,
  FiPlay,
  FiRepeat,
} from 'react-icons/fi';
import { Prayers } from './prayers';

const modes = [
  {
    id: 'azan',
    label: 'Azan',
    setting: 'azanSound',
  },
  {
    id: 'phone',
    label: 'Phone sound',
    setting: 'phoneSound',
  },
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
  const [previewSetting, setPreviewSetting] = useState<string | null>(null);
  const surface = useColorModeValue('white', 'gray.800');
  const border = useColorModeValue('blackAlpha.200', 'whiteAlpha.200');

  function cycleMode() {
    if (previewingSound) togglePreview(previewingSound);
    setModeIndex((modeIndex + 1) % modes.length);
  }

  const rows =
    mode.id === 'azan'
      ? [
          { ...mode, label: 'Azan for other prayers' },
          {
            id: 'fajr',
            label: 'Fajr Azan',
            setting: 'fajrAzanSound',
          },
        ]
      : [mode];

  return (
    <Stack
      gap={0}
      bg={surface}
      borderWidth="1px"
      borderColor={border}
      rounded="xl"
    >
      <Button
        variant="ghost"
        justifyContent="space-between"
        borderWidth={0}
        gap={2}
        minH="54px"
        disabled={busy}
        onClick={cycleMode}
      >
        <Text>Reminder sound</Text>
        <Text ml="auto" fontSize="sm" aria-live="polite">
          {mode.label}
        </Text>
        <Icon css={{ '&&': { boxSize: '1em' } }} asChild>
          <FiRepeat />
        </Icon>
      </Button>
      {rows.map(({ id, label, setting }) => {
        const choices = sounds.filter(
          ({ group }) =>
            group === id || (id !== 'phone' && group === 'imported')
        );
        const current =
          choices.find((sound) => sound.id === settings[setting]) ?? choices[0];
        if (!current) return null;
        return (
          <SoundPicker
            key={setting}
            label={label}
            group={id}
            choices={choices}
            current={current}
            border={border}
            busy={busy}
            playing={
              current.id === previewingSound && previewSetting === setting
            }
            onSelect={(sound) => save({ [setting]: sound.id })}
            onPreview={() => {
              setPreviewSetting(setting);
              togglePreview(current.id);
            }}
            onRemove={() => run(() => Prayers.deleteSound({ id: current.id }))}
          />
        );
      })}
      {mode.id === 'azan' && (
        <Button
          alignSelf="end"
          variant="ghost"
          size="sm"
          minH="44px"
          borderWidth={0}
          disabled={busy}
          onClick={importSound}
        >
          Import sound
        </Button>
      )}
    </Stack>
  );
}

function SoundPicker({
  label,
  group,
  choices,
  current,
  border,
  busy,
  playing,
  onSelect,
  onPreview,
  onRemove,
}) {
  const soundLabel = group === 'fajr' ? 'Fajr sound' : 'sound';

  function stepSound(offset) {
    const index = choices.indexOf(current);
    onSelect(choices[(index + offset + choices.length) % choices.length]);
  }

  return (
    <Stack
      role="group"
      aria-label={label}
      borderTopWidth="1px"
      borderColor={border}
      gap={0}
    >
      {group !== 'phone' && (
        <Text px={3} pt={2} fontSize="sm" fontWeight="semibold">
          {label}
        </Text>
      )}
      <HStack gap={0} px={1}>
        <IconButton
          aria-label={`Previous ${soundLabel}`}
          variant="ghost"
          size="sm"
          minW="44px"
          minH="44px"
          disabled={busy || choices.length < 2}
          onClick={() => stepSound(-1)}
        >
          <FiChevronLeft />
        </IconButton>
        <Box flex="1" minW={0} textAlign="center">
          <Text fontSize="sm" aria-live="polite">
            {current.label}
          </Text>
        </Box>
        <IconButton
          aria-label={`Next ${soundLabel}`}
          variant="ghost"
          size="sm"
          minW="44px"
          minH="44px"
          disabled={busy || choices.length < 2}
          onClick={() => stepSound(1)}
        >
          <FiChevronRight />
        </IconButton>
        <IconButton
          aria-label={
            playing ? `Stop ${soundLabel} preview` : `Preview ${soundLabel}`
          }
          variant="ghost"
          size="sm"
          minW="44px"
          minH="44px"
          disabled={busy}
          onClick={onPreview}
        >
          {playing ? <FiPause /> : <FiPlay />}
        </IconButton>
        {current.group === 'imported' && (
          <IconButton
            aria-label={`Remove ${current.label}`}
            variant="ghost"
            size="sm"
            minW="44px"
            minH="44px"
            disabled={busy}
            onClick={onRemove}
          >
            <TrashSVG dimensions="1em" monochrome />
          </IconButton>
        )}
      </HStack>
    </Stack>
  );
}
