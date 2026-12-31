export const backendStartupPolicy = {
  settingsPath: '/backend-hosting.json',
  settingsTimeoutMs: 1_500,
  settingsCacheMs: 5 * 60_000,
  // Client inactivity determines when a fresh health check is useful.
  idleThresholdMs: 14 * 60_000,
  startupTimeoutMs: 90_000,
  feedbackDelayMs: 3_000,
  probeTimeoutMs: 8_000,
  probeIntervalMs: 2_500,
} as const;
