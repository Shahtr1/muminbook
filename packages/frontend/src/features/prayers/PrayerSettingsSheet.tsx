import {
  Button,
  Drawer,
  Icon,
  NativeSelect,
  Stack,
  Text,
  Portal,
  Field,
} from '@chakra-ui/react';
import { FiMonitor, FiNavigation } from 'react-icons/fi';
import { useAppearance } from '../../app/platform/appearance';
import { calculationMethods, cities } from './prayers';

export function PrayerSettingsSheet({
  settings,
  busy,
  error,
  save,
  useDeviceLocation,
  onClose,
}) {
  const { followDevice } = useAppearance();
  return (
    <Drawer.Root
      open
      placement="bottom"
      onOpenChange={(e) => {
        if (!e.open) {
          onClose();
        }
      }}
    >
      <Portal>
        <Drawer.Backdrop />
        <Drawer.Positioner>
          <Drawer.Content maxH="90dvh" roundedTop="2xl">
            <Drawer.CloseTrigger minW="44px" minH="44px" />
            <Drawer.Header>Prayer settings</Drawer.Header>
            <Drawer.Body pb={6}>
              <Stack gap={4}>
                <Field.Root>
                  <Field.Label>Location</Field.Label>
                  <NativeSelect.Root disabled={busy}>
                    <NativeSelect.Field
                      minH="44px"
                      value={settings.location?.label || ''}
                      placeholder="Choose a city"
                      onChange={({ target }) => {
                        const location = cities.find(
                          ({ label }) => label === target.value
                        );
                        if (location) save({ location });
                      }}
                    >
                      {settings.location?.label === 'Device location' && (
                        <option>Device location</option>
                      )}
                      {cities.map(({ label }) => (
                        <option key={label}>{label}</option>
                      ))}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Field.Root>
                <Button
                  minH="44px"
                  variant="outline"
                  disabled={busy}
                  onClick={useDeviceLocation}
                >
                  <Icon asChild>
                    <FiNavigation />
                  </Icon>
                  Use device location
                </Button>
                {error && (
                  <Text color="red.500" role="alert">
                    {error}
                  </Text>
                )}
                <Field.Root>
                  <Field.Label>Calculation method</Field.Label>
                  <NativeSelect.Root disabled={busy}>
                    <NativeSelect.Field
                      minH="44px"
                      value={settings.method}
                      onChange={({ target }) => save({ method: target.value })}
                    >
                      {Object.entries(calculationMethods).map(
                        ([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        )
                      )}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Field.Root>
                <Field.Root>
                  <Field.Label>Asr calculation</Field.Label>
                  <NativeSelect.Root disabled={busy}>
                    <NativeSelect.Field
                      minH="44px"
                      value={String(settings.hanafi)}
                      onChange={({ target }) =>
                        save({ hanafi: target.value === 'true' })
                      }
                    >
                      <option value="false">Standard</option>
                      <option value="true">Hanafi</option>
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Field.Root>
                <Button minH="44px" variant="outline" onClick={followDevice}>
                  <Icon asChild>
                    <FiMonitor />
                  </Icon>
                  Use device theme
                </Button>
              </Stack>
            </Drawer.Body>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );
}
