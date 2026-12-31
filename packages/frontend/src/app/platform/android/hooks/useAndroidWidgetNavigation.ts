import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { useEffect, useEffectEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  androidSadaDownloadsPath,
  androidSadaWidgetPath,
} from '../../../window-apps/sada/sadaPaths';
import { isAndroidApp } from '../../platform';
import { stageSadaWidgetControl } from '../../../window-apps/sada/sadaWidgetControl';

type WidgetDestination = {
  destination?: string;
  control?: string;
  sessionId?: string;
  recordingId?: string;
};
let launchQibla = false;

const plugin = registerPlugin<{
  getLaunchDestination(): Promise<WidgetDestination>;
  addListener(
    name: 'open',
    callback: (event: WidgetDestination) => void
  ): Promise<PluginListenerHandle>;
}>('WidgetNavigation');

function destinationPath(event: WidgetDestination) {
  const { destination } = event;
  stageSadaWidgetControl(destination === 'sada-widget' ? event : {});
  if (destination === 'sada') return androidSadaDownloadsPath;
  if (destination === 'sada-widget') return androidSadaWidgetPath;
  if (destination === 'prayers') return '/prayers';
}

export async function prepareAndroidWidgetNavigation() {
  const destination = await plugin.getLaunchDestination().catch(() => ({}));
  launchQibla =
    'destination' in destination && destination.destination === 'qibla';
  const path = destinationPath(destination);
  if (path) window.history.replaceState(window.history.state, '', path);
}

export function opensQiblaAtLaunch() {
  return launchQibla;
}

export function useAndroidWidgetNavigation(openQibla: () => void) {
  const navigate = useNavigate();
  const open = useEffectEvent((event: WidgetDestination) => {
    if (event.destination === 'qibla') {
      openQibla();
      return;
    }
    const path = destinationPath(event);
    if (path) void navigate(path);
  });
  useEffect(() => {
    if (!isAndroidApp) return;
    let listening = true;
    const listener = Promise.resolve().then(() =>
      listening
        ? plugin.addListener('open', (event) => {
            if (listening) open(event);
          })
        : undefined
    );
    void listener.catch(() => undefined);
    return () => {
      listening = false;
      void listener.then((handle) => handle?.remove()).catch(() => undefined);
    };
  }, []);
}
