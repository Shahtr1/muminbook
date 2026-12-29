import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { CapacitorCookies } from '@capacitor/core';
import queryClient from './queryClient';
import { navigate } from '@/app/navigation/navigation.service';
import { isAndroidApp, isNativeApp } from '@/app/platform/platform';
import { androidSadaDownloadsPath } from '@/app/sada/sadaPaths';
import { androidSuhufDownloadsPath } from '@/app/suhuf/androidSuhufPaths';
import { BackendStartupError, withBackendStartup } from './backendConnection';

const nativeTimeout = 65_000;
const csrfHeader = 'X-CSRF-Token';
const safeMethods = new Set(['get', 'head', 'options']);
const options = {
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  ...(isNativeApp && { timeout: nativeTimeout }),
  adapter: (config: InternalAxiosRequestConfig) => {
    const adapter = axios.getAdapter(axios.defaults.adapter, config);
    // Native sign-out clears local cookies even when its short remote attempt fails.
    if (isNativeApp && config.timeout && config.timeout < nativeTimeout) {
      return adapter(config);
    }
    const send = async (startupEnabled: boolean) => {
      if (config.signal?.aborted) throw new axios.CanceledError();
      const response = await adapter(config);
      if (
        startupEnabled &&
        String(response.headers['content-type']).includes('text/html')
      ) {
        // The hosting provider can answer with an HTML page before Express starts.
        throw new axios.AxiosError(
          'Expected an API response',
          'ERR_NETWORK',
          config
        );
      }
      return response;
    };
    return withBackendStartup(
      send,
      safeMethods.has(config.method ?? 'get') ? isGatewayError : undefined
    );
  },
};

const TokenRefreshClient = axios.create(options);
const API = axios.create(options);
const CsrfClient = axios.create(options);
let csrfToken: Promise<string> | undefined;

function isGatewayError(error: unknown) {
  const { code, response } = error as AxiosError;
  return (
    code === 'ERR_NETWORK' || [502, 503, 504].includes(response?.status ?? 0)
  );
}

function getCsrfToken(timeout?: number) {
  csrfToken ??= CsrfClient.get<{ csrfToken: string }>('/auth/csrf', {
    headers: { [csrfHeader]: 'fetch' },
    timeout,
  })
    .then(({ data }) => data.csrfToken)
    .catch((error) => {
      csrfToken = undefined;
      throw error;
    });
  return csrfToken;
}

async function addCsrfToken(config: InternalAxiosRequestConfig) {
  if (!safeMethods.has(config.method ?? 'get')) {
    config.headers.set(csrfHeader, await getCsrfToken(config.timeout));
  }
  return config;
}

async function retryAfterCsrfFailure(
  error: AxiosError<{ errorCode?: string }>
) {
  const { config, response } = error;
  if (
    !config ||
    response?.status !== 403 ||
    response.data?.errorCode !== 'InvalidCsrfToken'
  ) {
    throw error;
  }

  // Another tab may have replaced the cookie. Retry once with its token.
  const cachedToken = csrfToken;
  if (
    cachedToken &&
    (await cachedToken) === config.headers.get(csrfHeader) &&
    csrfToken === cachedToken
  ) {
    csrfToken = undefined;
  }
  return CsrfClient(await addCsrfToken(config));
}

for (const client of [API, TokenRefreshClient]) {
  client.interceptors.request.use(addCsrfToken);
  client.interceptors.response.use(undefined, retryAfterCsrfFailure);
}
TokenRefreshClient.interceptors.response.use((response) => response.data);

let nativeRefresh: Promise<unknown> | undefined;
let nativeLogout: Promise<unknown> | undefined;

async function pauseDeviceDownloads() {
  try {
    const { pauseAndroidDownloads } =
      await import('@/app/sada/androidDownloads');
    await pauseAndroidDownloads();
  } catch {
    // A storage failure must not prevent signing out.
  }
}

async function clearNativeSession(logout) {
  try {
    if (isAndroidApp) await pauseDeviceDownloads();
    await nativeRefresh?.catch(() => {});
    return await logout();
  } finally {
    // Clear the local cookie jar even if Render cannot revoke the remote session now.
    try {
      await CapacitorCookies.clearAllCookies();
    } finally {
      csrfToken = undefined;
    }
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
  nativeRefresh ??= TokenRefreshClient.post('/auth/refresh').finally(() => {
    nativeRefresh = undefined;
  });
  return nativeRefresh;
}

API.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    if (error instanceof BackendStartupError) throw error;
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
        if (failure instanceof BackendStartupError) throw failure;
        const failedResponse = (
          failure as { response?: AxiosResponse } | undefined
        )?.response;
        if (failedResponse?.status === 401) {
          const { pathname, search, hash } = window.location;
          if (isAndroidApp && queryClient.getQueryData(['auth'])) {
            void pauseDeviceDownloads();
          }
          const offlineWindow =
            isAndroidApp &&
            [androidSadaDownloadsPath, androidSuhufDownloadsPath].includes(
              pathname
            );
          if (!offlineWindow) {
            queryClient.clear();
            if (!['/prayers', '/login'].includes(pathname)) {
              if (isAndroidApp) navigate('/login');
              else
                navigate('/login', {
                  state: { redirectUrl: pathname + search + hash },
                });
            }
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
        await TokenRefreshClient.post('/auth/refresh');
        return TokenRefreshClient(config);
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

const backgroundClient = axios.create({
  baseURL: options.baseURL,
  withCredentials: true,
  timeout: 5000,
});

export async function postInBackground(
  path: string,
  body: unknown,
  signal: AbortSignal
) {
  const token =
    (await csrfToken) ??
    (
      await backgroundClient.get<{ csrfToken: string }>('/auth/csrf', {
        headers: { [csrfHeader]: 'fetch' },
        signal,
      })
    ).data?.csrfToken;
  if (!token) throw new Error('CSRF token unavailable');
  await backgroundClient.post(path, body, {
    headers: { [csrfHeader]: token },
    signal,
  });
}
