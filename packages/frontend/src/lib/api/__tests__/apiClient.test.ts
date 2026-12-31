import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest';

// Use vi.hoisted to ensure this runs before vi.mock
const { mockAxiosInstance, mockAxiosCreate } = vi.hoisted(() => {
  // Create a callable mock function that also has method properties
  const instance = vi.fn();
  instance.get = vi.fn();
  instance.post = vi.fn();
  instance.put = vi.fn();
  instance.delete = vi.fn();
  instance.patch = vi.fn();
  instance.interceptors = {
    request: {
      use: vi.fn(),
    },
    response: {
      use: vi.fn(),
    },
  };

  return {
    mockAxiosInstance: instance,
    mockAxiosCreate: vi.fn(() => instance),
  };
});

// Mock axios before any imports
vi.mock('axios', () => ({
  default: {
    create: mockAxiosCreate,
  },
}));

// Mock queryClient
vi.mock('../queryClient', () => ({
  default: {
    clear: vi.fn(),
  },
}));

// Mock navigation service
vi.mock('@/app/navigation/navigation.service', () => ({
  navigate: vi.fn(),
}));

describe('apiClient', () => {
  let API: typeof import('../apiClient').default;
  let postInBackground: typeof import('../apiClient').postInBackground;
  let createOptions;
  let responseSuccessHandler;
  let responseErrorHandler;
  let attachToken;
  let retryAfterCsrfFailure;

  beforeAll(async () => {
    ({ default: API, postInBackground } = await import('../apiClient'));
    createOptions = mockAxiosCreate.mock.calls[0]?.[0];
    [[attachToken]] = mockAxiosInstance.interceptors.request.use.mock.calls;
    [[, retryAfterCsrfFailure]] =
      mockAxiosInstance.interceptors.response.use.mock.calls;
    const interceptor =
      mockAxiosInstance.interceptors.response.use.mock.calls[3];
    [responseSuccessHandler, responseErrorHandler] = interceptor;
  });

  beforeEach(() => {
    // Clear mocks
    mockAxiosInstance.get.mockClear();
    mockAxiosInstance.post.mockClear();
    mockAxiosInstance.put.mockClear();
    mockAxiosInstance.delete.mockClear();
    mockAxiosInstance.patch.mockClear();

    // Set up window.location for tests
    history.replaceState({}, '', '/test-path');
  });

  describe('Response Interceptor - Success Handler', () => {
    it('should extract and return response.data on successful responses', async () => {
      const mockResponse = {
        data: { user: { id: 1, name: 'Test User' }, token: 'abc123' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      };

      const result = await responseSuccessHandler(mockResponse);

      expect(result).toEqual({
        user: { id: 1, name: 'Test User' },
        token: 'abc123',
      });
      expect(result).not.toHaveProperty('status');
      expect(result).not.toHaveProperty('headers');
    });
  });

  describe('Response Interceptor - Error Handler', () => {
    it('should reject with formatted error on non-401 errors', async () => {
      const mockError = {
        config: { url: '/api/test' },
        response: {
          status: 500,
          data: { message: 'Internal server error', errorCode: 'ServerError' },
        },
      };

      await expect(responseErrorHandler(mockError)).rejects.toEqual({
        status: 500,
        message: 'Internal server error',
        errorCode: 'ServerError',
      });
    });

    it('should reject with formatted error on 401 without InvalidAccessToken', async () => {
      const mockError = {
        config: { url: '/api/test' },
        response: {
          status: 401,
          data: { message: 'Unauthorized', errorCode: 'MissingToken' },
        },
      };

      await expect(responseErrorHandler(mockError)).rejects.toEqual({
        status: 401,
        message: 'Unauthorized',
        errorCode: 'MissingToken',
      });
    });

    it('should handle errors without response object', async () => {
      const mockError = {
        config: { url: '/api/test' },
        message: 'Network Error',
        code: 'ERR_NETWORK',
      };

      await expect(responseErrorHandler(mockError)).rejects.toEqual({
        status: undefined,
        code: 'ERR_NETWORK',
      });
    });

    it('should handle errors without response.data', async () => {
      const mockError = {
        config: { url: '/api/test' },
        response: {
          status: 404,
        },
      };

      await expect(responseErrorHandler(mockError)).rejects.toEqual({
        status: 404,
      });
    });
  });

  describe('Token Refresh Flow', () => {
    it('keeps the web session when the replay fails after a successful refresh', async () => {
      const queryClient = (await import('../queryClient')).default;
      const { navigate } = await import('@/app/navigation/navigation.service');
      vi.mocked(queryClient.clear).mockClear();
      vi.mocked(navigate).mockClear();
      const failure = new Error('Replay failed');
      mockAxiosInstance.post.mockResolvedValueOnce({});
      mockAxiosInstance.mockRejectedValueOnce(failure);

      await expect(
        responseErrorHandler({
          config: { url: '/user' },
          response: { status: 401, data: { errorCode: 'InvalidAccessToken' } },
        })
      ).rejects.toBe(failure);
      expect(queryClient.clear).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });

    it('preserves the intended destination when refresh fails on the sign-in page', async () => {
      history.replaceState({ redirectUrl: '/sada' }, '', '/login');
      const { navigate } = await import('@/app/navigation/navigation.service');
      vi.mocked(navigate).mockClear();
      mockAxiosInstance.post.mockRejectedValueOnce(new Error('Refresh failed'));

      await expect(
        responseErrorHandler({
          config: { url: '/user' },
          response: { status: 401, data: { errorCode: 'InvalidAccessToken' } },
        })
      ).rejects.toMatchObject({ status: 401 });

      expect(navigate).not.toHaveBeenCalled();
    });

    it('preserves the web session if token refresh is waiting for Render and times out', async () => {
      const { BackendStartupError } = await import('../backendConnection');
      const queryClient = (await import('../queryClient')).default;
      const { navigate } = await import('@/app/navigation/navigation.service');
      vi.mocked(queryClient.clear).mockClear();
      vi.mocked(navigate).mockClear();
      const failure = new BackendStartupError();
      mockAxiosInstance.post.mockRejectedValueOnce(failure);

      await expect(
        responseErrorHandler({
          config: { url: '/user' },
          response: { status: 401, data: { errorCode: 'InvalidAccessToken' } },
        })
      ).rejects.toBe(failure);
      expect(queryClient.clear).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });

    it('should attempt token refresh on 401 with InvalidAccessToken and retry original request on success', async () => {
      const originalRequest = {
        url: '/api/user/profile',
        method: 'get',
      };

      const mockError = {
        config: originalRequest,
        response: {
          status: 401,
          data: { errorCode: 'InvalidAccessToken', message: 'Token expired' },
        },
      };

      // Mock successful refresh and retry
      // First call: TokenRefreshClient.post('/auth/refresh') - returns success
      // Second call: TokenRefreshClient(config) - retries the original request
      mockAxiosInstance.post.mockResolvedValueOnce({ success: true });
      mockAxiosInstance.mockResolvedValueOnce({ id: 1, name: 'User' });

      const result = await responseErrorHandler(mockError);

      // Verify refresh was attempted
      expect(mockAxiosInstance.post).toHaveBeenCalledWith('/auth/refresh');

      // Verify original request was retried
      expect(mockAxiosInstance).toHaveBeenCalledWith(originalRequest);

      // Verify the result is from the retry
      expect(result).toEqual({ id: 1, name: 'User' });
    });

    it('should navigate to login and clear cache when token refresh fails', async () => {
      const mockError = {
        config: { url: '/api/test' },
        response: {
          status: 401,
          data: { errorCode: 'InvalidAccessToken', message: 'Token expired' },
        },
      };

      // Mock failed refresh
      mockAxiosInstance.post.mockRejectedValueOnce(new Error('Refresh failed'));

      // Import the mocked modules to verify they were called
      const queryClient = (await import('../queryClient')).default;
      const { navigate } = await import('@/app/navigation/navigation.service');

      // The error handler catches the refresh failure internally
      // It navigates to login but the outer catch block doesn't return anything
      // So the error will still propagate
      try {
        await responseErrorHandler(mockError);
        // If we reach here, the test should fail because an error should be thrown
        expect.fail('Expected error to be thrown');
      } catch (error) {
        // This is expected - the error handler navigates but still allows the error to propagate
      }

      // Verify queryClient was cleared
      expect(queryClient.clear).toHaveBeenCalled();

      // Verify navigation to login with redirect state
      expect(navigate).toHaveBeenCalledWith('/login', {
        state: { redirectUrl: '/test-path' },
      });
    });
  });

  describe('API Configuration', () => {
    it('should create axios instance with correct baseURL and credentials', () => {
      expect(createOptions).toHaveProperty('baseURL');
      expect(createOptions?.withCredentials).toBe(true);
    });

    it('should export the configured API instance', () => {
      expect(API).toBeDefined();
      expect(API).toBe(mockAxiosInstance);
    });
  });

  it('shares the CSRF token across writes and replaces it on a token rejection', async () => {
    const read = { method: 'get', headers: new Map() };
    const write = { method: 'patch', headers: new Map(), timeout: 5000 };
    const concurrentWrite = { ...write, headers: new Map() };

    await attachToken(read);
    expect(mockAxiosInstance.get).not.toHaveBeenCalled();

    mockAxiosInstance.get.mockResolvedValueOnce({
      data: { csrfToken: 'first' },
    });
    await Promise.all([attachToken(write), attachToken(concurrentWrite)]);
    expect(mockAxiosInstance.get).toHaveBeenCalledExactlyOnceWith(
      '/auth/csrf',
      {
        headers: { 'X-CSRF-Token': 'fetch' },
        timeout: 5000,
      }
    );
    expect(write.headers.get('X-CSRF-Token')).toBe('first');
    expect(concurrentWrite.headers.get('X-CSRF-Token')).toBe('first');

    mockAxiosInstance.get.mockResolvedValueOnce({
      data: { csrfToken: 'fresh' },
    });
    await retryAfterCsrfFailure({
      config: write,
      response: { status: 403, data: { errorCode: 'InvalidCsrfToken' } },
    });
    expect(write.headers.get('X-CSRF-Token')).toBe('fresh');
    expect(mockAxiosInstance).toHaveBeenCalledWith(write);

    const signal = new AbortController().signal;
    await postInBackground('/test', { saved: true }, signal);
    expect(mockAxiosInstance.get).toHaveBeenCalledTimes(2);
    expect(mockAxiosInstance.post).toHaveBeenCalledExactlyOnceWith(
      '/test',
      { saved: true },
      { headers: { 'X-CSRF-Token': 'fresh' }, signal }
    );
  });
});
