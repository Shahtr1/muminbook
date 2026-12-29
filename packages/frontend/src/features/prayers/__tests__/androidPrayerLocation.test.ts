import { beforeEach, expect, it, vi } from 'vitest';
import { getAndroidPrayerLocation } from '../androidPrayerLocation';

const { checkPermissions, requestPermissions, getCurrentPosition, locate } =
  vi.hoisted(() => ({
    checkPermissions: vi.fn(),
    requestPermissions: vi.fn(),
    getCurrentPosition: vi.fn(),
    locate: vi.fn(),
  }));

vi.mock('@capacitor/core', () => ({ registerPlugin: () => ({ locate }) }));
vi.mock('@capacitor/geolocation', () => ({
  Geolocation: { checkPermissions, requestPermissions, getCurrentPosition },
}));

const coordinates = { latitude: 40, longitude: -74 };
const options = { maximumAge: 60_000, requestPermission: true };

beforeEach(() => {
  vi.resetAllMocks();
  checkPermissions.mockResolvedValue({ coarseLocation: 'granted' });
});

it('uses the Android provider when the usual position request times out', async () => {
  getCurrentPosition.mockRejectedValue({ code: 'OS-PLUG-GLOC-0010' });
  locate.mockResolvedValue(coordinates);

  await expect(getAndroidPrayerLocation(options)).resolves.toEqual(coordinates);
  expect(locate).toHaveBeenCalledExactlyOnceWith({ maximumAge: 60_000 });
  expect(requestPermissions).not.toHaveBeenCalled();
});

it('keeps a successful approximate position without starting another lookup', async () => {
  getCurrentPosition.mockResolvedValue({ coords: coordinates });

  await expect(getAndroidPrayerLocation(options)).resolves.toEqual(coordinates);
  expect(getCurrentPosition).toHaveBeenCalledWith(
    expect.objectContaining({ enableHighAccuracy: false })
  );
  expect(locate).not.toHaveBeenCalled();
});

it('offers the city picker if both location providers fail', async () => {
  getCurrentPosition.mockRejectedValue({ code: 'OS-PLUG-GLOC-0010' });
  locate.mockRejectedValue(new Error('Location unavailable'));

  await expect(getAndroidPrayerLocation(options)).rejects.toThrow(
    'choose a city'
  );
});

it('does not request permission during an automatic compass lookup', async () => {
  checkPermissions.mockResolvedValue({ coarseLocation: 'prompt' });

  await expect(
    getAndroidPrayerLocation({ ...options, requestPermission: false })
  ).resolves.toBeUndefined();
  expect(requestPermissions).not.toHaveBeenCalled();
  expect(getCurrentPosition).not.toHaveBeenCalled();
  expect(locate).not.toHaveBeenCalled();
});
