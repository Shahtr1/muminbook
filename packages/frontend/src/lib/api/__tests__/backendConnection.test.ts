import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const origin = 'https://api.example.test';
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  fetchMock.mockReset();
  vi.stubEnv('VITE_API_URL', origin);
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it('stops checking after the startup budget and leaves the request safe to retry', async () => {
  fetchMock.mockImplementation(async (url) =>
    url === '/backend-hosting.json'
      ? Response.json({ apiOrigin: origin, wakeUpEnabled: true })
      : new Response('<h1>Starting</h1>', { status: 503 })
  );
  const { withBackendStartup, isWaitingForBackend } =
    await import('../backendConnection');
  const send = vi.fn();
  const result = expect(withBackendStartup(send)).rejects.toThrow(
    'Couldn’t reach Muminbook'
  );

  await vi.advanceTimersByTimeAsync(3000);
  expect(isWaitingForBackend()).toBe(true);
  await vi.advanceTimersByTimeAsync(87_000);
  await result;
  expect(isWaitingForBackend()).toBe(false);
  expect(send).not.toHaveBeenCalled();
  const calls = fetchMock.mock.calls.length;
  await vi.advanceTimersByTimeAsync(90_000);
  expect(fetchMock).toHaveBeenCalledTimes(calls);
});

it('keeps startup feedback hidden when a healthy backend has a slow request', async () => {
  fetchMock
    .mockResolvedValueOnce(
      Response.json({ apiOrigin: origin, wakeUpEnabled: true })
    )
    .mockResolvedValueOnce(Response.json({ status: 'healthy' }));
  const { withBackendStartup, isWaitingForBackend } =
    await import('../backendConnection');
  const response = Promise.withResolvers<string>();
  const result = withBackendStartup(() => response.promise);

  await vi.advanceTimersByTimeAsync(3000);
  expect(isWaitingForBackend()).toBe(false);
  response.resolve('done');
  await expect(result).resolves.toBe('done');
  expect(isWaitingForBackend()).toBe(false);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('allows one retry for a safe read and never replays a write', async () => {
  fetchMock.mockImplementation(async (url) =>
    Response.json(
      url === '/backend-hosting.json'
        ? { apiOrigin: origin, wakeUpEnabled: true }
        : { status: 'healthy' }
    )
  );
  const { withBackendStartup } = await import('../backendConnection');
  const gatewayError = new Error('Gateway failed');
  const read = vi
    .fn()
    .mockRejectedValueOnce(gatewayError)
    .mockResolvedValueOnce('done');
  const write = vi.fn().mockRejectedValue(gatewayError);

  await expect(
    withBackendStartup(read, (error) => error === gatewayError)
  ).resolves.toBe('done');
  expect(read).toHaveBeenCalledTimes(2);
  await expect(withBackendStartup(write)).rejects.toBe(gatewayError);
  expect(write).toHaveBeenCalledOnce();
});
