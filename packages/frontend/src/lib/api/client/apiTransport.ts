import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { isNativeApp } from '@/app/platform/platform';
import { withBackendStartup } from '../backendConnection';

const nativeTimeout = 65_000;
const safeMethods = new Set(['get', 'head', 'options']);

export function isSafeMethod(method?: string) {
  return safeMethods.has(method ?? 'get');
}

function isGatewayError(error: unknown) {
  const { code, response } = error as AxiosError;
  return (
    code === 'ERR_NETWORK' || [502, 503, 504].includes(response?.status ?? 0)
  );
}

export const apiOptions = {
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
        Object.entries(response.headers).some(
          ([name, value]) =>
            name.toLowerCase() === 'content-type' &&
            String(value).toLowerCase().includes('text/html')
        )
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
      isSafeMethod(config.method) ? isGatewayError : undefined
    );
  },
};
