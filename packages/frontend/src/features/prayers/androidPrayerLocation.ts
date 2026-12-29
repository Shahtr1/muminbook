import { registerPlugin } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

type Coordinates = { latitude: number; longitude: number };

const native = registerPlugin<{
  locate(options: { maximumAge: number }): Promise<Coordinates>;
}>('PrayerLocation');

export async function getAndroidPrayerLocation({
  maximumAge,
  requestPermission,
}: {
  maximumAge: number;
  requestPermission: boolean;
}): Promise<Coordinates | undefined> {
  let permission;
  try {
    permission = await Geolocation.checkPermissions();
    if (requestPermission && permission.coarseLocation !== 'granted') {
      permission = await Geolocation.requestPermissions({
        permissions: ['coarseLocation'],
      });
    }
  } catch (error) {
    if ((error as { code?: string } | null)?.code === 'OS-PLUG-GLOC-0007') {
      throw new Error('Turn on Location in Android settings or choose a city.');
    }
    throw error;
  }
  if (permission.coarseLocation !== 'granted') {
    if (!requestPermission) return;
    throw new Error(
      'Allow location access in Android settings or choose a city.'
    );
  }

  try {
    const { coords } = await Geolocation.getCurrentPosition({
      enableHighAccuracy: false,
      timeout: 8_000,
      maximumAge,
    });
    return { latitude: coords.latitude, longitude: coords.longitude };
  } catch {
    return native.locate({ maximumAge }).catch(() => {
      throw new Error(
        'Could not find your location. Try again outdoors or choose a city.'
      );
    });
  }
}
