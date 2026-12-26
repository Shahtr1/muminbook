import { isNativeApp } from '@/app/platform/platform';

const apiUrl = import.meta.env.VITE_API_URL;
let apiOrigin: string | undefined;
try {
  apiOrigin = new URL(apiUrl).origin;
} catch {
  // A missing or relative API URL opts out of hosted startup checks.
}
const productionOrigin = 'https://muminbook.com';
const settingsPath = '/backend-hosting.json';
const settingsUrl = isNativeApp
  ? `${productionOrigin}${settingsPath}`
  : settingsPath;
// Activity in this client indicates when a check is useful, even if other clients kept Render active.
const expectedIdleTime = 14 * 60_000;
const startupWait = 90_000;

const listeners = new Set<() => void>();
let showStartupWait = false;
let lastResponse = -Infinity;
let settings: { expires: number; enabled: Promise<boolean> } | undefined;
let probe: Promise<boolean> | undefined;
let startup: Promise<void> | undefined;

export class BackendStartupError extends Error {
  constructor() {
    super('Couldn’t reach Muminbook. Please try again.');
  }
}

export function subscribeToBackend(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isWaitingForBackend() {
  return showStartupWait;
}

function setStartupWaitVisible(visible: boolean) {
  if (showStartupWait === visible) return;
  showStartupWait = visible;
  listeners.forEach((listener) => listener());
}

async function fetchJson(url: string, timeout: number) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      fetch(url, {
        credentials: 'omit',
        cache: 'no-store',
        signal: controller.signal,
      }).then((response) => (response.ok ? response.json() : undefined)),
      new Promise<undefined>((resolve) => {
        timer = setTimeout(() => {
          resolve(undefined);
          controller.abort();
        }, timeout);
      }),
    ]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

function wakeUpEnabled() {
  if (import.meta.env.MODE === 'mobile-local') return Promise.resolve(false);
  const productionClient =
    import.meta.env.PROD &&
    (isNativeApp || window.location.origin === productionOrigin);
  if (!apiOrigin || (!productionClient && import.meta.env.MODE !== 'test')) {
    return Promise.resolve(false);
  }

  if (settings && settings.expires > Date.now()) return settings.enabled;

  const enabled = fetchJson(settingsUrl, 1500).then(
    (config) => config?.wakeUpEnabled === true && config.apiOrigin === apiOrigin
  );
  settings = { enabled, expires: Date.now() + 5 * 60_000 };
  return enabled;
}

function checkBackend(timeout = 8_000) {
  probe ??= fetchJson(`${apiUrl.replace(/\/$/, '')}/`, timeout)
    .then((body) => {
      if (body?.status !== 'healthy') return false;
      lastResponse = Date.now();
      return true;
    })
    .finally(() => {
      probe = undefined;
    });
  return probe;
}

async function waitForBackend() {
  const deadline = Date.now() + startupWait;
  const timer = setTimeout(() => setStartupWaitVisible(true), 3000);
  try {
    while (navigator.onLine && Date.now() < deadline) {
      if (await checkBackend(Math.min(8_000, deadline - Date.now()))) return;
      const remaining = deadline - Date.now();
      if (remaining <= 0 || !navigator.onLine) break;
      await new Promise((resolve) =>
        setTimeout(resolve, Math.min(2500, remaining))
      );
    }
    throw new BackendStartupError();
  } finally {
    clearTimeout(timer);
    setStartupWaitVisible(false);
  }
}

function waitForStartup() {
  startup ??= waitForBackend().finally(() => {
    startup = undefined;
  });
  return startup;
}

export async function warmBackend() {
  if (
    navigator.onLine &&
    (await wakeUpEnabled()) &&
    Date.now() - lastResponse >= expectedIdleTime
  ) {
    await checkBackend();
  }
}

export async function withBackendStartup<T>(
  send: (wakeUpEnabled: boolean) => Promise<T>,
  canRetry?: (error: unknown) => boolean
) {
  if (!navigator.onLine || !(await wakeUpEnabled())) return send(false);
  if (Date.now() - lastResponse >= expectedIdleTime) await waitForStartup();

  try {
    const response = await send(true);
    lastResponse = Date.now();
    return response;
  } catch (error) {
    if (!canRetry?.(error) || !navigator.onLine) throw error;
    await waitForStartup();
    return send(true);
  }
}
