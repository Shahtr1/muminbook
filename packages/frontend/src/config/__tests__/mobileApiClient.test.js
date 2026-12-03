import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  refresh: vi.fn(),
  retry: vi.fn(),
  install: vi.fn(),
  navigate: vi.fn(),
  clear: vi.fn(),
  clearCookies: vi.fn(),
}));

vi.mock('@/features/mobile/platform.js', () => ({ isNativeApp: true }));
vi.mock('@capacitor/core', () => ({
  CapacitorCookies: { clearAllCookies: mocks.clearCookies },
}));
vi.mock('@/services/navigation.service.js', () => ({
  navigate: mocks.navigate,
}));
vi.mock('../queryClient.js', () => ({ default: { clear: mocks.clear } }));
vi.mock('axios', () => ({
  default: {
    create: vi
      .fn()
      .mockReturnValueOnce(
        Object.assign(mocks.retry, {
          get: mocks.refresh,
          interceptors: { response: { use: vi.fn() } },
        })
      )
      .mockReturnValueOnce({
        interceptors: { response: { use: mocks.install } },
      }),
  },
}));

import { endNativeSession } from '../apiClient.js';

const handle = mocks.install.mock.calls[0][1];
const expired = (url) => ({
  config: { url },
  response: { status: 401, data: { errorCode: 'InvalidAccessToken' } },
});

beforeEach(() => {
  mocks.refresh.mockReset();
  mocks.retry.mockReset();
  mocks.navigate.mockClear();
  mocks.clear.mockClear();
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
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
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
    await expect(handle(expired('/readings/uthmani'))).rejects.toEqual({
      status: 401,
    });
    expect(mocks.clear).toHaveBeenCalledOnce();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});
