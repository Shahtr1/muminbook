import type {
  AxiosError,
  AxiosInstance,
  InternalAxiosRequestConfig,
} from 'axios';
import { isSafeMethod } from './apiTransport';

const csrfHeader = 'X-CSRF-Token';

export function createCsrfProtection(
  csrfClient: AxiosInstance,
  backgroundClient: AxiosInstance
) {
  let csrfToken: Promise<string> | undefined;

  function getCsrfToken(timeout?: number) {
    csrfToken ??= csrfClient
      .get<{ csrfToken: string }>('/auth/csrf', {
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
    if (!isSafeMethod(config.method)) {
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
    return csrfClient(await addCsrfToken(config));
  }

  function clearToken() {
    csrfToken = undefined;
  }

  async function postInBackground(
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

  return { addCsrfToken, retryAfterCsrfFailure, clearToken, postInBackground };
}
