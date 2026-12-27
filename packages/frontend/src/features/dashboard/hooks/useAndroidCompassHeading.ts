import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { useEffect, useState } from 'react';
import type { DashboardCoordinates } from '../dashboardDirection';

type HeadingReading = {
  degrees?: number;
  accuracy?: number;
  calibrate?: boolean;
  level?: boolean;
  interference?: boolean;
};

const Compass = registerPlugin<{
  start(coords: DashboardCoordinates): Promise<{ available: boolean }>;
  stop(): Promise<void>;
  addListener(
    name: 'heading',
    listener: (value: HeadingReading) => void
  ): Promise<PluginListenerHandle>;
}>('MuminbookQiblaCompass');

type CompassUpdate = { reading: HeadingReading } | { unavailable: true };

export function useAndroidCompassHeading(position?: DashboardCoordinates) {
  const latitude = position?.latitude;
  const longitude = position?.longitude;
  const [sample, setSample] = useState<{
    latitude: number;
    longitude: number;
    update: CompassUpdate;
  }>();

  useEffect(() => {
    if (latitude === undefined || longitude === undefined) return;
    const coords = { latitude, longitude };
    let active = true;
    let listener: PluginListenerHandle | undefined;
    function publish(update: CompassUpdate) {
      if (active) setSample({ ...coords, update });
    }
    const timeout = window.setTimeout(
      () => publish({ unavailable: true }),
      4000
    );
    void Compass.addListener('heading', (reading) => {
      window.clearTimeout(timeout);
      publish({ reading });
    })
      .then(async (handle) => {
        if (!active) return handle.remove();
        listener = handle;
        const { available } = await Compass.start(coords);
        if (!available) publish({ unavailable: true });
      })
      .catch(() => publish({ unavailable: true }));
    return () => {
      active = false;
      window.clearTimeout(timeout);
      void listener?.remove().catch(() => {});
      void Compass.stop().catch(() => {});
    };
  }, [latitude, longitude]);

  return sample &&
    sample.latitude === latitude &&
    sample.longitude === longitude
    ? sample.update
    : undefined;
}
