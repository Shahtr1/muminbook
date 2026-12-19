import { beforeEach, expect, it, vi } from 'vitest';
import { runQuranImportJob } from '../services/quran-import-job.service.js';
import { setTimeout as delay } from 'node:timers/promises';
import { syncQuran } from '../services/sync-quran.service.js';
import { syncIbnKathir } from '../services/sync-ibn-kathir.service.js';
import { syncSahih } from '../services/sync-sahih.service.js';
import initQuranCatalogs from '../seed/initQuranCatalogs.js';

vi.mock('node:timers/promises', () => ({ setTimeout: vi.fn() }));
vi.mock('../services/sync-quran.service.js', () => ({ syncQuran: vi.fn() }));
vi.mock('../services/sync-ibn-kathir.service.js', () => ({
  syncIbnKathir: vi.fn(),
}));
vi.mock('../services/sync-sahih.service.js', () => ({ syncSahih: vi.fn() }));
vi.mock('../seed/initQuranCatalogs.js', () => ({ default: vi.fn() }));
vi.mock('../services/quran-import-lease.service.js', () => ({
  withQuranImportLease: (run: () => Promise<unknown>) => run(),
}));

const createClient = vi.fn<Parameters<typeof runQuranImportJob>[0]>();
const current = {
  changed: false,
  withdrawn: false,
  hasActiveEdition: true,
  ayat: undefined,
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(syncQuran).mockResolvedValue(current);
  vi.mocked(syncSahih).mockResolvedValue(current);
  vi.mocked(syncIbnKathir).mockResolvedValue(current);
});

it('runs Arabic first and retries only the failed edition with increasing delays', async () => {
  vi.mocked(syncSahih)
    .mockRejectedValueOnce(new Error('unavailable'))
    .mockRejectedValueOnce(new Error('unavailable'));

  await runQuranImportJob(createClient);

  expect(vi.mocked(initQuranCatalogs)).toHaveBeenCalledBefore(
    vi.mocked(syncQuran)
  );
  expect(vi.mocked(syncQuran)).toHaveBeenCalledBefore(vi.mocked(syncSahih));
  expect(syncQuran).toHaveBeenCalledOnce();
  expect(syncSahih).toHaveBeenCalledTimes(3);
  expect(syncIbnKathir).toHaveBeenCalledOnce();
  expect(vi.mocked(syncSahih)).toHaveBeenCalledBefore(vi.mocked(syncIbnKathir));
  expect(vi.mocked(delay).mock.calls).toEqual([[30_000], [120_000]]);
});

it('fails after three failed Arabic attempts without attempting Saheeh', async () => {
  vi.mocked(syncQuran).mockRejectedValue(new Error('invalid snapshot'));
  await expect(runQuranImportJob(createClient)).rejects.toThrow(
    'invalid snapshot'
  );
  expect(syncQuran).toHaveBeenCalledTimes(3);
  expect(syncSahih).not.toHaveBeenCalled();
  expect(syncIbnKathir).not.toHaveBeenCalled();
});

it('skips Saheeh when the Arabic edition has been withdrawn', async () => {
  vi.mocked(syncQuran).mockResolvedValue({
    ...current,
    changed: true,
    withdrawn: true,
    hasActiveEdition: false,
  });
  await runQuranImportJob(createClient);
  expect(syncSahih).not.toHaveBeenCalled();
});
