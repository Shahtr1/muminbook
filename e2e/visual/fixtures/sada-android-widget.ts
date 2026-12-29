import type { Page } from '@playwright/test';

type Control = 'toggle' | 'previous' | 'next';

export async function sadaAndroidWidget(
  page: Page,
  options: {
    online: boolean;
    control?: Control;
    recordingId?: string;
    sessionId?: string;
    history?: boolean;
    saved?: string[];
    index?: number;
    position?: number;
    repeat?: 'off' | 'all';
    dark?: boolean;
    holdLibrary?: boolean;
  }
) {
  await page.addInitScript((fixture) => {
    const sessionId = fixture.sessionId ?? 'sada';
    const libraryReady = fixture.holdLibrary
      ? new Promise<void>((resolve) => {
          window.addEventListener(
            'sada-fixture-library-ready',
            () => resolve(),
            { once: true }
          );
        })
      : Promise.resolve();
    Object.defineProperty(navigator, 'onLine', { get: () => fixture.online });
    localStorage.setItem(
      'muminbook-appearance',
      fixture.dark ? 'dark' : 'light'
    );
    if (fixture.history) {
      localStorage.setItem(
        `muminbook-playback-v1:android-device:${sessionId}`,
        JSON.stringify({
          index: fixture.index ?? 0,
          position: fixture.position ?? 12,
          repeat: fixture.repeat ?? 'off',
          queue: ['Al-Fatihah', 'Al-Baqarah'].map((title, index) => ({
            id: `7:${index + 1}`,
            recordingSetId: '7',
            surah: index + 1,
            title,
            arabic: '',
            reciter: 'Mishary Rashid Alafasy',
            duration: 90,
          })),
        })
      );
    }
    const headers = (name: string, ...methods: string[]) => ({
      name,
      methods: [
        ...methods.map((method) => ({ name: method, rtype: 'promise' })),
        { name: 'addListener', rtype: 'callback' },
        { name: 'removeListener', rtype: 'promise' },
      ],
    });
    Object.assign(window, {
      CapacitorCustomPlatform: { name: 'android' },
      Capacitor: {
        PluginHeaders: [
          headers('WidgetNavigation', 'getLaunchDestination'),
          headers('RecitationDownloads', 'status', 'readLibrary'),
          headers('RecitationMedia', 'publish', 'forget'),
          headers('OfflineReading', 'read'),
        ],
        nativePromise: async (
          _plugin: string,
          method: string,
          options: {
            state?: { sessionId: string; recordingId: string; status: string };
            recordingId?: string;
          }
        ) => {
          switch (method) {
            case 'getLaunchDestination':
              return {
                destination: 'sada-widget',
                control: fixture.control,
                sessionId,
                recordingId: fixture.recordingId ?? '7:1',
              };
            case 'status':
              return Object.fromEntries(
                (fixture.saved ?? []).map((key) => [
                  key,
                  {
                    state: 'ready',
                    url: `${location.origin}/local-fixture/${key}.wav`,
                    duration: 90,
                  },
                ])
              );
            case 'readLibrary':
              await libraryReady;
              return {};
            case 'publish':
              if (options.state) {
                const { sessionId, recordingId, status } = options.state;
                document.documentElement.dataset.widgetPlayback = `${sessionId}/${recordingId}/${status}`;
              }
              return {};
            case 'forget':
              document.documentElement.dataset.widgetForgotten =
                options.recordingId;
              return {};
            default:
              return {};
          }
        },
        nativeCallback: async () => 'widget-fixture-listener',
      },
    });
  }, options);
}
