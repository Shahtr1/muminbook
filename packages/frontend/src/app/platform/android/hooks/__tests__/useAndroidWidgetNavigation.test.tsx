import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  getSadaWidgetControl,
  stageSadaWidgetControl,
} from '../../../../window-apps/sada/sadaWidgetControl';
import {
  opensQiblaAtLaunch,
  prepareAndroidWidgetNavigation,
  useAndroidWidgetNavigation,
} from '../useAndroidWidgetNavigation';

const native = vi.hoisted(() => ({
  android: true,
  getLaunchDestination: vi.fn(),
  addListener: vi.fn(),
  navigate: vi.fn(),
}));
vi.mock('@capacitor/core', () => ({ registerPlugin: () => native }));
vi.mock('react-router-dom', () => ({ useNavigate: () => native.navigate }));
vi.mock('../../../platform', () => ({
  get isAndroidApp() {
    return native.android;
  },
}));

const widget = {
  destination: 'sada-widget',
  control: 'next',
  sessionId: 'session',
  recordingId: 'book:1',
};
const initialUrl = window.location.href;

beforeEach(() => {
  vi.resetAllMocks();
  native.android = true;
});
afterEach(() => {
  window.history.replaceState(null, '', initialUrl);
  stageSadaWidgetControl({});
});

it('stages playback on cold launch and clears it on a later Qibla launch', async () => {
  native.getLaunchDestination
    .mockResolvedValueOnce(widget)
    .mockResolvedValueOnce({ destination: 'qibla' });
  await prepareAndroidWidgetNavigation();
  expect(window.location.pathname + window.location.search).toBe(
    '/sada/downloads?entry=widget'
  );
  expect(getSadaWidgetControl()).toEqual({
    action: 'next',
    sessionId: 'session',
    recordingId: 'book:1',
  });
  expect(opensQiblaAtLaunch()).toBe(false);

  window.history.replaceState(null, '', '/dashboard');
  await prepareAndroidWidgetNavigation();
  expect(opensQiblaAtLaunch()).toBe(true);
  expect(window.location.pathname).toBe('/dashboard');
  expect(getSadaWidgetControl()).toBeUndefined();

  native.getLaunchDestination.mockRejectedValueOnce(
    new Error('Bridge unavailable')
  );
  await prepareAndroidWidgetNavigation();
  expect(opensQiblaAtLaunch()).toBe(false);
  expect(window.location.pathname).toBe('/dashboard');
});

it('routes live widget events and removes a handle that resolves after unmount', async () => {
  const handle = Promise.withResolvers<{ remove: () => Promise<void> }>();
  native.addListener.mockReturnValue(handle.promise);
  const openQibla = vi.fn();
  const { rerender, unmount } = renderHook(
    ({ open }) => useAndroidWidgetNavigation(open),
    {
      initialProps: { open: vi.fn() },
    }
  );
  rerender({ open: openQibla });
  await waitFor(() =>
    expect(native.addListener).toHaveBeenCalledExactlyOnceWith(
      'open',
      expect.any(Function)
    )
  );
  const receive = native.addListener.mock.calls[0][1];
  act(() => {
    receive({ destination: 'qibla' });
    receive(widget);
    receive({ destination: 'sada' });
    receive({ destination: 'prayers' });
    receive({ destination: 'unrecognized' });
  });
  expect(openQibla).toHaveBeenCalledOnce();
  expect(native.navigate.mock.calls).toEqual([
    ['/sada/downloads?entry=widget'],
    ['/sada/downloads'],
    ['/prayers'],
  ]);
  expect(getSadaWidgetControl()).toBeUndefined();
  unmount();
  const remove = vi.fn(async () => undefined);
  handle.resolve({ remove });
  receive(widget);
  await waitFor(() => expect(remove).toHaveBeenCalledOnce());
  expect(native.navigate).toHaveBeenCalledTimes(3);
  expect(getSadaWidgetControl()).toBeUndefined();
});

it('leaves the native bridge idle on web and during an immediate unmount', async () => {
  native.android = false;
  const web = renderHook(() => useAndroidWidgetNavigation(vi.fn()));
  await act(async () => {});
  web.unmount();
  native.android = true;
  const android = renderHook(() => useAndroidWidgetNavigation(vi.fn()));
  android.unmount();
  await act(async () => {});
  expect(native.addListener).not.toHaveBeenCalled();
});
