import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { navigate, clearCookies, pauseDownloads } = vi.hoisted(() => ({
  navigate: vi.fn(),
  clearCookies: vi.fn(),
  pauseDownloads: vi.fn(),
}));

vi.mock('@/app/navigation/navigation.service', () => ({ navigate }));
vi.mock('@capacitor/core', () => ({
  CapacitorCookies: { clearAllCookies: clearCookies },
}));
vi.mock('@/app/window-apps/sada/androidDownloads', () => ({
  pauseAndroidDownloads: pauseDownloads,
}));

const adapter =
  vi.fn<(config: InternalAxiosRequestConfig) => Promise<AxiosResponse>>();
const originalAdapter = axios.defaults.adapter;

function response(
  config: InternalAxiosRequestConfig,
  data: unknown,
  status = 200
) {
  return {
    config,
    data,
    status,
    statusText: String(status),
    headers: new AxiosHeaders(),
  };
}

function apiError(
  config: InternalAxiosRequestConfig,
  status: number,
  errorCode: string
) {
  return new AxiosError(
    errorCode,
    undefined,
    config,
    undefined,
    response(config, { errorCode }, status)
  );
}

async function loadClient(native = false) {
  vi.doMock('@/app/platform/platform', () => ({
    isNativeApp: native,
    isAndroidApp: native,
  }));
  return import('../apiClient');
}

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  adapter.mockReset();
  axios.defaults.adapter = adapter;
  vi.stubEnv('VITE_API_URL', '');
  window.history.replaceState(null, '', '/suhuf/study?tab=notes#passage');
});

afterEach(async () => {
  axios.defaults.adapter = originalAdapter;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  const { default: cache } = await import('../queryClient');
  cache.clear();
  window.history.replaceState(null, '', '/');
});

describe('requests while the backend wakes up', () => {
  function enableHostedStartup() {
    const origin = 'https://api.example.test';
    vi.stubEnv('VITE_API_URL', origin);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        Response.json(
          url.endsWith('/backend-hosting.json')
            ? { apiOrigin: origin, wakeUpEnabled: true }
            : { status: 'healthy' }
        )
      )
    );
  }

  it('retries a hosted HTML response once for a read and never replays the write', async () => {
    enableHostedStartup();
    const reads = vi.fn();
    const writes = vi.fn();
    adapter.mockImplementation(async (config) => {
      if (config.url === '/auth/csrf')
        return response(config, { csrfToken: 'token' });
      if (config.method === 'get') {
        reads();
        if (reads.mock.calls.length === 2)
          return response(config, { items: [] });
      } else writes();
      return {
        ...response(config, '<html>Starting</html>'),
        headers: new AxiosHeaders({ 'Content-Type': 'text/html' }),
      };
    });
    const { default: API } = await loadClient();

    await expect(API.get('/books')).resolves.toEqual({ items: [] });
    expect(reads).toHaveBeenCalledTimes(2);
    await expect(API.post('/suhuf', {})).rejects.toMatchObject({
      code: 'ERR_NETWORK',
    });
    expect(writes).toHaveBeenCalledOnce();
  });

  it.each([503, 404])(
    'only retries a read after HTTP %i when it is a gateway error',
    async (status) => {
      enableHostedStartup();
      adapter.mockImplementation(async (config) => {
        if (adapter.mock.calls.length === 1)
          throw apiError(config, status, 'Unavailable');
        return response(config, {});
      });
      const { default: API } = await loadClient();
      if (status === 503) {
        await expect(API.get('/books')).resolves.toEqual({});
        expect(adapter).toHaveBeenCalledTimes(2);
      } else {
        await expect(API.get('/books')).rejects.toMatchObject({ status });
        expect(adapter).toHaveBeenCalledOnce();
      }
    }
  );

  it('does not send the cancelled request when the backend becomes ready', async () => {
    enableHostedStartup();
    const startup = Promise.withResolvers<Response>();
    vi.mocked(fetch).mockReturnValueOnce(startup.promise);
    const { default: API } = await loadClient();
    const controller = new AbortController();
    const result = expect(
      API.get('/books', { signal: controller.signal })
    ).rejects.toMatchObject({ code: 'ERR_CANCELED' });
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    controller.abort();
    startup.resolve(Response.json({ wakeUpEnabled: false }));
    await result;
    expect(adapter).not.toHaveBeenCalled();
  });
});

describe('CSRF protection through the API client', () => {
  it('shares one bootstrap between parallel writes and refreshes a stale token once', async () => {
    let bootstraps = 0;
    const tokens: unknown[] = [];
    adapter.mockImplementation(async (config) => {
      if (config.url === '/auth/csrf') {
        expect(config.headers.get('X-CSRF-Token')).toBe('fetch');
        return response(config, { csrfToken: `token-${++bootstraps}` });
      }
      const token = config.headers.get('X-CSRF-Token');
      tokens.push(token);
      if (token === 'token-1') throw apiError(config, 403, 'InvalidCsrfToken');
      return response(config, { saved: config.url });
    });
    const { default: API } = await loadClient();

    await expect(
      Promise.all([API.patch('/first', {}), API.post('/second', {})])
    ).resolves.toEqual([{ saved: '/first' }, { saved: '/second' }]);
    expect(bootstraps).toBe(2);
    expect(tokens).toEqual(['token-1', 'token-1', 'token-2', 'token-2']);
  });

  it('stops after a second rejection and never retries unrelated forbidden writes', async () => {
    adapter.mockImplementation(async (config) => {
      if (config.url === '/auth/csrf')
        return response(config, { csrfToken: 'token' });
      throw apiError(
        config,
        403,
        config.url === '/protected' ? 'Forbidden' : 'InvalidCsrfToken'
      );
    });
    const { default: API } = await loadClient();

    await expect(API.post('/stale', {})).rejects.toMatchObject({
      status: 403,
      errorCode: 'InvalidCsrfToken',
    });
    await expect(API.post('/protected', {})).rejects.toMatchObject({
      status: 403,
      errorCode: 'Forbidden',
    });
    expect(adapter.mock.calls.map(([config]) => config.url)).toEqual([
      '/auth/csrf',
      '/stale',
      '/auth/csrf',
      '/stale',
      '/protected',
    ]);
  });

  it('recovers after a failed token request and preserves an abort signal on background saves', async () => {
    const signal = new AbortController().signal;
    adapter.mockRejectedValueOnce(new AxiosError('Offline', 'ERR_NETWORK'));
    adapter.mockImplementation(async (config) => {
      if (config.url === '/auth/csrf')
        return response(config, { csrfToken: 'new-token' });
      return response(config, { saved: true });
    });
    const { default: API, postInBackground } = await loadClient();

    await expect(API.patch('/first', {})).rejects.toMatchObject({
      code: 'ERR_NETWORK',
    });
    await expect(API.patch('/first', {})).resolves.toEqual({ saved: true });
    await postInBackground('/position', { offset: 9 }, signal);
    const background = adapter.mock.calls.at(-1)?.[0];
    expect(background?.signal).toBe(signal);
    expect(background?.headers.get('X-CSRF-Token')).toBe('new-token');
    expect(
      adapter.mock.calls.filter(([config]) => config.url === '/auth/csrf')
    ).toHaveLength(2);
  });

  it('bootstraps background writes without an active token and stops when the response has no token', async () => {
    const signal = new AbortController().signal;
    adapter.mockImplementation(async (config) => {
      expect(config.signal).toBe(signal);
      return response(config, config.url === '/auth/csrf' ? {} : null);
    });
    const { postInBackground } = await loadClient();
    await expect(postInBackground('/position', {}, signal)).rejects.toThrow(
      'CSRF token unavailable'
    );
    expect(adapter.mock.calls.map(([config]) => config.url)).toEqual([
      '/auth/csrf',
    ]);
  });
});

describe('session recovery through the API client', () => {
  it('replays an expired web request and unwraps the response without redirecting', async () => {
    let firstRead = true;
    adapter.mockImplementation(async (config) => {
      if (config.url === '/auth/csrf')
        return response(config, { csrfToken: 'token' });
      if (config.url === '/auth/refresh') {
        expect(config.headers.get('X-CSRF-Token')).toBe('token');
        return response(config, {});
      }
      expect(config.headers.has('X-CSRF-Token')).toBe(false);
      if (firstRead) {
        firstRead = false;
        throw apiError(config, 401, 'InvalidAccessToken');
      }
      return response(config, { id: 'study' });
    });
    const { default: API } = await loadClient();
    await expect(API.get('/study')).resolves.toEqual({ id: 'study' });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('returns to the complete web address after sign-in when refresh is rejected', async () => {
    adapter.mockImplementation(async (config) => {
      if (config.url === '/auth/csrf')
        return response(config, { csrfToken: 'token' });
      throw apiError(config, 401, 'InvalidAccessToken');
    });
    const { default: API } = await loadClient();
    const { default: cache } = await import('../queryClient');
    cache.setQueryData(['auth'], { id: 'reader' });

    await expect(API.get('/study')).rejects.toMatchObject({ status: 401 });
    expect(cache.getQueryData(['auth'])).toBeUndefined();
    expect(navigate).toHaveBeenCalledWith('/login', {
      state: { redirectUrl: '/suhuf/study?tab=notes#passage' },
    });
  });

  it('shares a native refresh between concurrent requests and replays each request', async () => {
    const refresh = Promise.withResolvers<void>();
    const attempted = new Set<string | undefined>();
    adapter.mockImplementation(async (config) => {
      if (config.url === '/auth/csrf')
        return response(config, { csrfToken: 'token' });
      if (config.url === '/auth/refresh') {
        await refresh.promise;
        return response(config, {});
      }
      if (!attempted.has(config.url)) {
        attempted.add(config.url);
        throw apiError(config, 401, 'InvalidAccessToken');
      }
      return response(config, config.url);
    });
    const { default: API } = await loadClient(true);
    const result = Promise.all([API.get('/first'), API.get('/second')]);
    await vi.waitFor(() =>
      expect(
        adapter.mock.calls.some(([config]) => config.url === '/auth/refresh')
      ).toBe(true)
    );
    refresh.resolve();
    await expect(result).resolves.toEqual(['/first', '/second']);
    expect(
      adapter.mock.calls.filter(([config]) => config.url === '/auth/refresh')
    ).toHaveLength(1);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('coalesces native sign-out and clears cookies even if the remote sign-out fails', async () => {
    const failure = new Error('Remote logout unavailable');
    const logout = vi.fn().mockRejectedValue(failure);
    const { endNativeSession } = await loadClient(true);
    const result = endNativeSession(logout);
    expect(endNativeSession(logout)).toBe(result);
    await expect(result).rejects.toBe(failure);
    expect(logout).toHaveBeenCalledOnce();
    expect(pauseDownloads).toHaveBeenCalledOnce();
    expect(clearCookies).toHaveBeenCalledOnce();
  });
});
