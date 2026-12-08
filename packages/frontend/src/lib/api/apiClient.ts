import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
} from 'axios';
import { CapacitorCookies } from '@capacitor/core';
import queryClient from './queryClient';
import { navigate } from '@/app/navigation/navigation.service';
import { isNativeApp } from '@/app/platform/platform';

const options = {
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  ...(isNativeApp && { timeout: 65_000 }),
};

const TokenRefreshClient = axios.create(options);

TokenRefreshClient.interceptors.response.use((response) => response.data);

const API = axios.create(options);
let nativeRefresh: Promise<unknown> | undefined;
let nativeLogout: Promise<unknown> | undefined;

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
        const failedResponse = (
          failure as { response?: AxiosResponse } | undefined
        )?.response;
        if (failedResponse?.status === 401) {
          queryClient.clear();
          const redirectUrl = window.location.pathname;
          if (!['/prayers', '/login'].includes(redirectUrl)) {
            navigate('/login', { state: { redirectUrl } });
          }
        }
        throw {
          status: failedResponse?.status,
          ...failedResponse?.data,
        };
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

// These methods resolve to the body because the interceptor unwraps Axios responses.
type BodyClient = Omit<AxiosInstance, 'get' | 'post' | 'patch' | 'delete'> & {
  get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T>;
  patch<T = unknown>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig
  ): Promise<T>;
  delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>;
};

export default API as BodyClient;
