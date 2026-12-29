import {
  Capacitor,
  registerPlugin,
  type PluginListenerHandle,
} from '@capacitor/core';
import type {
  SystemPlayback,
  SystemPlaybackCommand,
  SystemPlaybackState,
} from '@muminbook/sada';

interface RecitationMediaPlugin {
  publish: (options: { state: SystemPlaybackState | null }) => Promise<void>;
  forget: (options: {
    sessionId: string;
    recordingId: string;
  }) => Promise<void>;
  addListener: (
    event: 'transport',
    listener: (command: SystemPlaybackCommand) => void
  ) => Promise<PluginListenerHandle>;
}

const media = registerPlugin<RecitationMediaPlugin>('RecitationMedia');

export function forgetAndroidPlayback(sessionId: string, recordingId: string) {
  void media.forget({ sessionId, recordingId }).catch(reportMediaError);
}

export const androidPlayback: SystemPlayback | undefined =
  Capacitor.getPlatform() === 'android'
    ? {
        positionIntervalSeconds: 5,
        publish(state) {
          void media.publish({ state }).catch(reportMediaError);
        },
        forget: forgetAndroidPlayback,
        subscribe(listener) {
          let subscribed = true;
          const handle = media.addListener('transport', (command) => {
            if (subscribed) listener(command);
          });
          void handle.catch(reportMediaError);
          return () => {
            subscribed = false;
            void handle
              .then((subscription) => subscription.remove())
              .catch(reportMediaError);
          };
        },
      }
    : undefined;

function reportMediaError(error: unknown) {
  if (import.meta.env.DEV)
    console.warn('[Sada] Android media controls unavailable', error);
}
