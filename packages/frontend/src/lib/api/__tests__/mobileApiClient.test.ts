import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  refresh: vi.fn(),
  retry: vi.fn(),
  install: vi.fn(),
  navigate: vi.fn(),
  clear: vi.fn(),
  clearCookies: vi.fn(),
  android: false,
  pause: vi.fn(),
  currentUser: undefined as { _id: string } | undefined,
}));

vi.mock('@/app/platform/platform', () => ({
  isNativeApp: true,
  get isAndroidApp() {
    return mocks.android;
  },
}));
vi.mock('@/app/window-apps/sada/androidDownloads', () => ({
  pauseAndroidDownloads: mocks.pause,
}));
vi.mock('@capacitor/core', () => ({
  CapacitorCookies: { clearAllCookies: mocks.clearCookies },
}));
vi.mock('@/app/navigation/navigation.service', () => ({
  navigate: mocks.navigate,
}));
vi.mock('../queryClient', () => ({
  default: { clear: mocks.clear, getQueryData: () => mocks.currentUser },
}));
vi.mock('axios', () => ({
  default: {
    create: vi
      .fn()
      .mockReturnValueOnce(
        Object.assign(mocks.retry, {
          post: mocks.refresh,
          interceptors: {
            request: { use: vi.fn() },
            response: { use: vi.fn() },
          },
        })
      )
      .mockReturnValueOnce({
        interceptors: {
          request: { use: vi.fn() },
          response: { use: mocks.install },
        },
      }),
  },
}));

import { endNativeSession } from '../apiClient';

const handle = mocks.install.mock.calls[1][1];
const expired = (url) => ({
  config: { url },
  response: { status: 401, data: { errorCode: 'InvalidAccessToken' } },
});

beforeEach(() => {
  mocks.refresh.mockReset();
  mocks.retry.mockReset();
  mocks.navigate.mockClear();
  mocks.clear.mockClear();
  mocks.android = false;
  mocks.currentUser = undefined;
  mocks.pause.mockReset().mockResolvedValue(undefined);
  mocks.clearCookies.mockReset().mockResolvedValue(undefined);
  history.replaceState({}, '', '/dashboard');
});

describe('native session recovery', () => {
  it('clears device cookies if a single shared sign-out request fails offline', async () => {
    const failure = new Error('offline');
    const logout = vi.fn().mockRejectedValue(failure);
    const a = endNativeSession(logout);
    const b = endNativeSession(logout);
    await expect(Promise.allSettled([a, b])).resolves.toEqual([
      { status: 'rejected', reason: failure },
      { status: 'rejected', reason: failure },
    ]);
    expect(logout).toHaveBeenCalledOnce();
    expect(mocks.clearCookies).toHaveBeenCalledOnce();
  });
  it('refreshes one session for concurrent account and saved Suhuf requests', async () => {
    mocks.refresh.mockResolvedValue({});
    mocks.retry.mockImplementation(({ url }) => Promise.resolve(url));
    await expect(
      Promise.all([handle(expired('/user')), handle(expired('/suhuf/abc'))])
    ).resolves.toEqual(['/user', '/suhuf/abc']);
    expect(mocks.refresh).toHaveBeenCalledExactlyOnceWith('/auth/refresh');
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('preserves the session when Render cannot answer a refresh', async () => {
    mocks.refresh.mockRejectedValue(new Error('offline'));
    await expect(handle(expired('/user'))).rejects.toEqual({
      status: undefined,
    });
    expect(mocks.clear).not.toHaveBeenCalled();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('lets local pages remain open after a refresh is rejected', async () => {
    history.replaceState({}, '', '/prayers');
    mocks.refresh.mockRejectedValue({ response: { status: 401 } });
    await expect(handle(expired('/books/indopak'))).rejects.toEqual({
      status: 401,
    });
    expect(mocks.clear).toHaveBeenCalledOnce();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it.each(['/sada/downloads', '/android/suhuf/downloads'])(
    'keeps %s open when a guest has no session',
    async (path) => {
      mocks.android = true;
      history.replaceState({}, '', path);
      mocks.refresh.mockRejectedValue({ response: { status: 401 } });
      await expect(handle(expired('/user'))).rejects.toEqual({ status: 401 });
      expect(mocks.clear).not.toHaveBeenCalled();
      expect(mocks.navigate).not.toHaveBeenCalled();
    }
  );

  it('pauses Android downloads before clearing cookies on sign-out', async () => {
    mocks.android = true;
    await endNativeSession(async () => {});
    expect(mocks.pause).toHaveBeenCalledOnce();
    expect(mocks.pause.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.clearCookies.mock.invocationCallOrder[0]
    );
  });
});
