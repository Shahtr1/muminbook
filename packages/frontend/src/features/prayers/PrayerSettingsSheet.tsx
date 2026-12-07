import {
  Button,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerHeader,
  DrawerOverlay,
  FormControl,
  FormLabel,
  Icon,
  Select,
  Stack,
  Text,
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
    <Drawer isOpen placement="bottom" onClose={onClose}>
      <DrawerOverlay />
      <DrawerContent maxH="90dvh" roundedTop="2xl">
        <DrawerCloseButton minW="44px" minH="44px" />
        <DrawerHeader>Prayer settings</DrawerHeader>
        <DrawerBody pb={6}>
          <Stack spacing={4}>
            <FormControl>
              <FormLabel>Location</FormLabel>
              <Select
                minH="44px"
                isDisabled={busy}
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
              </Select>
            </FormControl>
            <Button
              minH="44px"
              variant="outline"
              leftIcon={<Icon as={FiNavigation} />}
              isDisabled={busy}
              onClick={useDeviceLocation}
            >
              Use device location
            </Button>
            {error && (
              <Text color="red.500" role="alert">
                {error}
              </Text>
            )}
            <FormControl>
              <FormLabel>Calculation method</FormLabel>
              <Select
                minH="44px"
                value={settings.method}
                isDisabled={busy}
                onChange={({ target }) => save({ method: target.value })}
              >
                {Object.entries(calculationMethods).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </FormControl>
            <FormControl>
              <FormLabel>Asr calculation</FormLabel>
              <Select
                minH="44px"
                value={String(settings.hanafi)}
                isDisabled={busy}
                onChange={({ target }) =>
                  save({ hanafi: target.value === 'true' })
                }
              >
                <option value="false">Standard</option>
                <option value="true">Hanafi</option>
              </Select>
            </FormControl>
            <Button
              minH="44px"
              variant="outline"
              leftIcon={<Icon as={FiMonitor} />}
              onClick={followDevice}
            >
              Use device theme
            </Button>
          </Stack>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
