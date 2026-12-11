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
import { XNativeSelectIndicator } from '@muminbook/web/ui/forms/XNativeSelectIndicator';
import { CloseIcon } from '@muminbook/web/ui/icons/chakraIcons';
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
        <Drawer.Backdrop bg="blackAlpha.600" />
        <Drawer.Positioner>
          <Drawer.Content
            maxH="90dvh"
            roundedTop="2xl"
            bg={{ base: 'white', _dark: 'gray.700' }}
          >
            <Drawer.CloseTrigger minW="44px" minH="44px" top={2} insetEnd={3}>
              <CloseIcon
                css={{ '&&': { boxSize: '12px' } }}
                color={{ base: 'black', _dark: 'whiteAlpha.900' }}
              />
            </Drawer.CloseTrigger>
            <Drawer.Header py={4}>
              <Drawer.Title fontSize="xl" lineHeight={1.5}>
                Prayer settings
              </Drawer.Title>
            </Drawer.Header>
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
                    <XNativeSelectIndicator
                      color={{ base: 'gray.600', _dark: 'whiteAlpha.700' }}
                    />
                  </NativeSelect.Root>
                </Field.Root>
                <Button
                  minH="44px"
                  variant="outline"
                  fontSize="md"
                  lineHeight={1.2}
                  disabled={busy}
                  onClick={useDeviceLocation}
                >
                  <Icon css={{ '&&': { boxSize: '1em' } }} asChild>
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
                    <XNativeSelectIndicator
                      color={{ base: 'gray.600', _dark: 'whiteAlpha.700' }}
                    />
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
                    <XNativeSelectIndicator
                      color={{ base: 'gray.600', _dark: 'whiteAlpha.700' }}
                    />
                  </NativeSelect.Root>
                </Field.Root>
                <Button
                  minH="44px"
                  variant="outline"
                  fontSize="md"
                  lineHeight={1.2}
                  onClick={followDevice}
                >
                  <Icon css={{ '&&': { boxSize: '1em' } }} asChild>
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
