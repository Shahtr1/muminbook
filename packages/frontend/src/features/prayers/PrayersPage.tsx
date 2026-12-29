import { Tooltip } from '@muminbook/web/ui/tooltip';
import {
  Alert,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  IconButton,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useColorModeValue } from '@muminbook/web/ui/theme/ColorMode';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiArrowLeft,
  FiBell,
  FiBellOff,
  FiCloud,
  FiMapPin,
  FiMoon,
  FiSettings,
  FiSun,
  FiSunrise,
  FiSunset,
  FiVolume2,
  FiSmartphone,
} from 'react-icons/fi';
import { useAppearance } from '../../app/platform/appearance';
import { prayerNames, prayerTimeLabel, Prayers } from './prayers';
import { PrayerSettingsSheet } from './PrayerSettingsSheet';
import { PrayerSoundSetting } from './PrayerSoundSetting';
import { usePrayers } from './usePrayers';

const schedule = [
  ['FAJR', FiSunrise],
  ['SUNRISE', FiSun],
  ['DHUHR', FiSun],
  ['ASR', FiCloud],
  ['MAGHRIB', FiSunset],
  ['ISHA', FiMoon],
] as const;
function VibrateIcon(props) {
  return (
    <Icon {...props} asChild>
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="3.5" fill="currentColor" />
        <path
          d="M6 7a8 8 0 0 0 0 10M18 7a8 8 0 0 1 0 10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    </Icon>
  );
}

const reminderModes = {
  AZAN: { label: 'Azan', icon: FiVolume2, next: 'PHONE' },
  PHONE: { label: 'Phone sound', icon: FiSmartphone, next: 'VIBRATE' },
  VIBRATE: { label: 'Vibrate only', icon: VibrateIcon, next: 'OFF' },
  OFF: { label: 'Off', icon: FiBellOff, next: 'AZAN' },
} as const;

function ReminderAccess({ state, busy, run }) {
  if (!Object.keys(state.settings.reminderModes).length) return null;

  if (!state.notificationsAllowed) {
    return (
      <Alert.Root status="warning" rounded="lg" alignItems="flex-start">
        <Alert.Indicator />
        <Stack gap={2}>
          <Text>Allow notifications for prayer reminders.</Text>
          <Flex gap={2} wrap="wrap">
            <Button
              size="sm"
              minH="44px"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await Prayers.requestNotifications();
                  return Prayers.getState();
                })
              }
            >
              Allow notifications
            </Button>
            <Button
              size="sm"
              minH="44px"
              variant="ghost"
              disabled={busy}
              onClick={() => run(() => Prayers.openNotificationSettings())}
            >
              Settings
            </Button>
          </Flex>
        </Stack>
      </Alert.Root>
    );
  }
  if (!state.exactAlarmsAllowed) {
    return (
      <Alert.Root status="warning" rounded="lg" alignItems="flex-start">
        <Alert.Indicator />
        <Stack>
          <Text>Allow Alarms &amp; reminders to get alerts on time.</Text>
          <Button
            size="sm"
            minH="44px"
            w="fit-content"
            disabled={busy}
            onClick={() => run(() => Prayers.openAlarmSettings())}
          >
            Alarm settings
          </Button>
        </Stack>
      </Alert.Root>
    );
  }
  if (!state.scheduleAvailable) {
    return (
      <Alert.Root status="warning" rounded="lg">
        <Alert.Indicator />
        Check your location and calculation method to schedule a reminder.
      </Alert.Root>
    );
  }
  return null;
}

export function PrayersPage() {
  const {
    state,
    busy,
    error,
    save,
    run,
    useDeviceLocation,
    importSound,
    togglePreview,
  } = usePrayers();
  const { colorMode, toggleAppearance } = useAppearance();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<'settings' | null>(null);
  const settings = state?.settings;
  const zone = settings?.location?.zone || undefined;
  const today = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'full',
    timeZone: zone,
  }).format(new Date());
  const surface = useColorModeValue('white', 'gray.800');
  const muted = useColorModeValue('gray.600', 'gray.300');
  const accent = useColorModeValue('brand.700', 'brand.200');
  const accentSurface = useColorModeValue('brand.50', 'whiteAlpha.100');

  function goBack() {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/', { replace: true });
  }

  return (
    <Stack as="main" maxW="520px" mx="auto" px={4} pt={2} pb={6} gap={4}>
      <Grid
        as="header"
        templateColumns="44px 1fr 44px"
        alignItems="center"
        minH="52px"
      >
        <IconButton
          aria-label="Back"
          variant="ghost"
          onClick={goBack}
          minH="44px"
        >
          <Icon boxSize={5} asChild>
            <FiArrowLeft />
          </Icon>
        </IconButton>
        <Heading as="h1" size="md" textAlign="center">
          Prayers
        </Heading>
        <IconButton
          aria-label={
            colorMode === 'dark'
              ? 'Switch to light mode'
              : 'Switch to dark mode'
          }
          variant="ghost"
          onClick={toggleAppearance}
          minH="44px"
        >
          <Icon boxSize={5} as={colorMode === 'dark' ? FiSun : FiMoon} />
        </IconButton>
      </Grid>
      {error && !sheet && (
        <Alert.Root status="error" rounded="lg">
          <Alert.Indicator />
          {error}
        </Alert.Root>
      )}
      {!settings && !error && (
        <Spinner aria-label="Loading prayer settings" alignSelf="center" />
      )}
      {settings && (
        <>
          <Box
            bg={accentSurface}
            borderWidth="1px"
            borderColor="border"
            rounded="2xl"
            px={4}
            pt={3}
            pb={4}
          >
            <Flex align="center" justify="space-between" gap={3}>
              <Stack gap={0} minW={0}>
                <HStack color={accent} gap={2}>
                  <Icon asChild>
                    <FiMapPin />
                  </Icon>
                  <Text fontWeight="semibold" lineClamp={1}>
                    {settings.location?.label || 'Set your location'}
                  </Text>
                </HStack>
                <Text fontSize="sm" color={muted}>
                  {today}
                </Text>
              </Stack>
              <IconButton
                aria-label="Prayer settings"
                variant="ghost"
                minW="44px"
                minH="44px"
                onClick={() => setSheet('settings')}
              >
                <Icon boxSize={5} asChild>
                  <FiSettings />
                </Icon>
              </IconButton>
            </Flex>
            {state.nextPrayer ? (
              <Flex
                mt={3}
                pt={3}
                borderTopWidth="1px"
                borderColor="border"
                align="center"
                justify="space-between"
                gap={3}
              >
                <Box>
                  <Text fontSize="xs" color={muted}>
                    Next prayer
                  </Text>
                  <Heading as="h2" size="lg">
                    {prayerNames[state.nextPrayer.name]}
                  </Heading>
                </Box>
                <Text
                  fontSize="xl"
                  color={accent}
                  fontWeight="bold"
                  fontVariantNumeric="tabular-nums"
                >
                  {prayerTimeLabel(state.nextPrayer.time, zone)}
                </Text>
              </Flex>
            ) : (
              !settings.location && (
                <Button
                  mt={3}
                  minH="44px"
                  variant="outline"
                  onClick={() => setSheet('settings')}
                >
                  Choose a location
                </Button>
              )
            )}
          </Box>
          <ReminderAccess state={state} busy={busy} run={run} />
          <Stack
            as="section"
            aria-label="Prayer times"
            gap={0}
            bg={surface}
            borderWidth="1px"
            borderColor="border"
            rounded="2xl"
            overflow="hidden"
          >
            {schedule.map(([id, symbol], index) => {
              const sunrise = id === 'SUNRISE';
              const name = sunrise ? 'Sunrise' : prayerNames[id];
              const mode = (!sunrise && settings.reminderModes[id]) || 'OFF';
              const reminder = reminderModes[mode];
              return (
                <Grid
                  key={id}
                  templateColumns="1fr auto 44px"
                  alignItems="center"
                  gap={2}
                  px={3}
                  minH="54px"
                  borderTopWidth={index ? '1px' : 0}
                  borderColor="border"
                >
                  <HStack gap={2} color={sunrise ? muted : undefined}>
                    <Icon
                      as={symbol}
                      boxSize={5}
                      color={sunrise ? muted : accent}
                      aria-hidden="true"
                    />
                    <Text fontWeight={sunrise ? 'normal' : 'semibold'}>
                      {name}
                    </Text>
                  </HStack>
                  <Text
                    fontVariantNumeric="tabular-nums"
                    color={sunrise ? muted : undefined}
                  >
                    {state.times[id]
                      ? prayerTimeLabel(state.times[id], zone)
                      : '—'}
                  </Text>
                  {!sunrise && (
                    <Tooltip content={reminder.label}>
                      <IconButton
                        aria-label={`${name} reminder, ${reminder.label}. Tap for ${reminderModes[reminder.next].label}`}
                        color={mode === 'OFF' ? muted : accent}
                        variant="ghost"
                        minH="44px"
                        disabled={
                          busy || (mode === 'OFF' && !settings.location)
                        }
                        onClick={() =>
                          save({
                            reminderModes: {
                              ...settings.reminderModes,
                              [id]: reminder.next,
                            },
                          })
                        }
                      >
                        <Icon boxSize={5} aria-hidden="true" asChild>
                          <reminder.icon />
                        </Icon>
                      </IconButton>
                    </Tooltip>
                  )}
                </Grid>
              );
            })}
          </Stack>
          <PrayerSoundSetting
            {...{ state, busy, save, run, importSound, togglePreview }}
          />
          <Button
            variant="plain"
            alignSelf="center"
            size="sm"
            minH="44px"
            borderWidth={0}
            lineHeight="normal"
            asChild
          >
            <Link to="/prayers/sound-credits">Sound credits</Link>
          </Button>
          {sheet === 'settings' && (
            <PrayerSettingsSheet
              {...{ settings, busy, error, save, useDeviceLocation }}
              onClose={() => setSheet(null)}
            />
          )}
        </>
      )}
    </Stack>
  );
}
