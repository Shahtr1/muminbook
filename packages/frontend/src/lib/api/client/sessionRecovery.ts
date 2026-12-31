import type { AxiosError, AxiosInstance, AxiosResponse } from 'axios';
import { CapacitorCookies } from '@capacitor/core';
import { navigate } from '@/app/navigation/navigation.service';
import { isAndroidApp, isNativeApp } from '@/app/platform/platform';
import { androidSadaDownloadsPath } from '@/app/window-apps/sada/sadaPaths';
import { androidSuhufDownloadsPath } from '@/app/window-apps/suhuf/androidSuhufPaths';
import { BackendStartupError } from '../backendConnection';
import queryClient from '../queryClient';

async function pauseDeviceDownloads() {
  try {
    const { pauseAndroidDownloads } =
      await import('@/app/window-apps/sada/androidDownloads');
    await pauseAndroidDownloads();
  } catch {
    // A storage failure must not prevent signing out.
  }
}

function handleExpiredNativeSession() {
  const { pathname, search, hash } = window.location;
  if (isAndroidApp && queryClient.getQueryData(['auth'])) {
    void pauseDeviceDownloads();
  }
  if (
    isAndroidApp &&
    [androidSadaDownloadsPath, androidSuhufDownloadsPath].includes(pathname)
  ) {
    return;
  }

  queryClient.clear();
  if (pathname === '/prayers' || pathname === '/login') return;
  if (isAndroidApp) {
    navigate('/login');
  } else {
    navigate('/login', { state: { redirectUrl: pathname + search + hash } });
  }
}

export function createSessionRecovery(
  refreshClient: AxiosInstance,
  clearCsrfToken: () => void
) {
  let nativeRefresh: Promise<unknown> | undefined;
  let nativeLogout: Promise<unknown> | undefined;

  async function clearNativeSession(logout: () => Promise<unknown>) {
    try {
      if (isAndroidApp) await pauseDeviceDownloads();
      await nativeRefresh?.catch(() => {});
      return await logout();
    } finally {
      // Clear the local cookie jar even if Render cannot revoke the remote session now.
      try {
        await CapacitorCookies.clearAllCookies();
      } finally {
        clearCsrfToken();
      }
    }
  }

  function endNativeSession(logout: () => Promise<unknown>) {
    nativeLogout ??= clearNativeSession(logout).finally(() => {
      nativeLogout = undefined;
    });
    return nativeLogout;
  }

  function refreshNativeSession() {
    // The backend can rotate the refresh cookie. Parallel protected requests share one refresh.
    nativeRefresh ??= refreshClient.post('/auth/refresh').finally(() => {
      nativeRefresh = undefined;
    });
    return nativeRefresh;
  }

  async function handleResponseError(
    error: AxiosError<{ errorCode?: string }>
  ) {
    if (error instanceof BackendStartupError) throw error;
    const { config, response } = error;
    const { status, data } = response || {};
    const expired = status === 401 && data?.errorCode === 'InvalidAccessToken';

    if (isNativeApp && expired) {
      if (nativeLogout) throw { status, ...data };
      try {
        await refreshNativeSession();
        return await refreshClient(config!);
      } catch (failure) {
        if (failure instanceof BackendStartupError) throw failure;
        const failedResponse = (
          failure as { response?: AxiosResponse } | undefined
        )?.response;
        if (failedResponse?.status === 401) handleExpiredNativeSession();
        throw {
          status: failedResponse?.status,
          ...failedResponse?.data,
        };
      }
    }

    if (expired) {
      try {
        await refreshClient.post('/auth/refresh');
        // Let the caller receive replay errors after a successful refresh.
        return refreshClient(config!);
      } catch (failure) {
        if (failure instanceof BackendStartupError) throw failure;
        queryClient.clear();
        const { pathname, search, hash } = window.location;
        if (pathname !== '/login')
          navigate('/login', {
            state: { redirectUrl: pathname + search + hash },
          });
      }
    }

    return Promise.reject({
      ...(status === undefined && error.code && { code: error.code }),
      status,
      ...data,
    });
  }

  return { endNativeSession, handleResponseError };
}
