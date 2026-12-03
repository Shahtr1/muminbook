import axios from 'axios';
import { CapacitorCookies } from '@capacitor/core';
import queryClient from './queryClient.js';
import { navigate } from '@/services/navigation.service.js';
import { isNativeApp } from '@/features/mobile/platform.js';

const options = {
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  ...(isNativeApp && { timeout: 65_000 }),
};

const TokenRefreshClient = axios.create(options);

TokenRefreshClient.interceptors.response.use((response) => response.data);

const API = axios.create(options);
let nativeRefresh;
let nativeLogout;

async function clearNativeSession(logout) {
  try {
    await nativeRefresh?.catch(() => {});
    return await logout();
  } finally {
    // Clear the local cookie jar even if Render cannot revoke the remote session now.
    await CapacitorCookies.clearAllCookies();
  }
}

export function endNativeSession(logout) {
  nativeLogout ??= clearNativeSession(logout).finally(() => {
    nativeLogout = undefined;
  });
  return nativeLogout;
}

function refreshNativeSession() {
  // The backend can rotate the refresh cookie. Parallel protected requests share one refresh.
  nativeRefresh ??= TokenRefreshClient.get('/auth/refresh').finally(() => {
    nativeRefresh = undefined;
  });
  return nativeRefresh;
}

API.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const { config, response } = error;
    const { status, data } = response || {};

    if (
      isNativeApp &&
      status === 401 &&
      data?.errorCode === 'InvalidAccessToken'
    ) {
      if (nativeLogout) throw { status, ...data };
      try {
        await refreshNativeSession();
        return await TokenRefreshClient(config);
      } catch (failure) {
        const failedResponse = failure.response;
        if (failedResponse?.status === 401) {
          queryClient.clear();
          const redirectUrl = window.location.pathname;
          if (!['/prayers', '/login'].includes(redirectUrl)) {
            navigate('/login', { state: { redirectUrl } });
          }
        }
        throw { status: failedResponse?.status, ...failedResponse?.data };
      }
    }

    // try to refresh access token behind the scenes
    if (status === 401 && data?.errorCode === 'InvalidAccessToken') {
      try {
        await TokenRefreshClient.get('/auth/refresh');
        return TokenRefreshClient(config);
      } catch (error) {
        queryClient.clear();
        navigate('/login', {
          state: { redirectUrl: window.location.pathname },
        });
      }
    }

    return Promise.reject({ status, ...data });
  }
);

export default API;
