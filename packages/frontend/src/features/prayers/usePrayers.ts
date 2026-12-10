import { useEffect, useRef, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import { Prayers, type PrayerSettings, type PrayerState } from './prayers';

export function usePrayers() {
  const [state, setState] = useState<PrayerState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>('');
  const operation = useRef(false);
  const request = useRef(0);

  async function run(
    action: () => Promise<PrayerState | void>,
    fallback?: string
  ) {
    if (operation.current) return;
    operation.current = true;
    request.current += 1;
    setBusy(true);
    setError('');
    try {
      const result = await action();
      if (result) setState(result);
      return result;
    } catch (failure) {
      setError(
        (failure as { message?: string } | undefined)?.message || fallback
      );
    } finally {
      operation.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    async function refresh() {
      if (document.hidden || operation.current) return;
      const current = ++request.current;
      try {
        const result = await Prayers.getState();
        if (current === request.current) setState(result);
      } catch {
        if (current === request.current)
          setError(
            'Could not load prayer settings. Reopen Prayers to try again.'
          );
      }
    }

    refresh();
    const listener = Prayers.addListener('previewEnded', ({ failed } = {}) => {
      if (failed) setError('Could not preview this sound.');
      refresh();
    });
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      request.current += 1;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      listener.then((handle) => handle.remove()).catch(() => {});
      Prayers.stopPreview().catch(() => {});
    };
  }, []);

  const save = (update: Partial<PrayerSettings>) =>
    run(() =>
      Prayers.saveSettings({ settings: { ...state!.settings, ...update } })
    );

  const useDeviceLocation = () =>
    run(async () => {
      const { coarseLocation } = await Geolocation.requestPermissions({
        permissions: ['coarseLocation'],
      });
      if (coarseLocation !== 'granted') {
        throw new Error(
          'Location access was denied. Choose a city to continue.'
        );
      }
      const { coords } = await Geolocation.getCurrentPosition({
        enableHighAccuracy: false,
        timeout: 15_000,
        maximumAge: 300_000,
      });
      return Prayers.saveSettings({
        settings: {
          ...state!.settings,
          location: {
            label: 'Device location',
            latitude: coords.latitude,
            longitude: coords.longitude,
            // The Android scheduler uses the current device timezone for this choice.
            zone: '',
          },
        },
      });
    }, 'Could not find your location. Choose a city to continue.');

  const importSound = () =>
    run(async () => (await Prayers.importSound()).state);

  const togglePreview = (id: string) =>
    run(async () => {
      if (state!.previewingSound === id) {
        await Prayers.stopPreview();
      } else {
        await Prayers.previewSound({ id });
      }
      return Prayers.getState();
    });

  return {
    state,
    busy,
    error,
    save,
    run,
    useDeviceLocation,
    importSound,
    togglePreview,
  };
}
