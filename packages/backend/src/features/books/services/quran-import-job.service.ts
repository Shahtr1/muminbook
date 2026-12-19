import { setTimeout as delay } from 'node:timers/promises';
import { log } from '../../../utils/log.js';
import initQuranCatalogs from '../seed/initQuranCatalogs.js';
import { withQuranImportLease } from './quran-import-lease.service.js';
import type { createQuranFoundationClient } from './quran-foundation.client.js';
import { syncQuran } from './sync-quran.service.js';
import { syncIbnKathir } from './sync-ibn-kathir.service.js';
import { syncSahih } from './sync-sahih.service.js';

export async function retryQuranImportStep<T>(
  label: string,
  run: () => Promise<T>
) {
  const retryDelays = [30_000, 120_000];
  for (const retryDelay of retryDelays) {
    try {
      return await run();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      log.info(
        `${label} failed (${message}). Retrying in ${retryDelay / 1000}s.`
      );
      await delay(retryDelay);
    }
  }
  return run();
}

export function runQuranImportJob(
  createClient: () => ReturnType<typeof createQuranFoundationClient>
) {
  return withQuranImportLease(async () => {
    const arabic = await retryQuranImportStep('Arabic Quran sync', async () => {
      await initQuranCatalogs();
      return syncQuran(await createClient());
    });
    logImportResult('Arabic Quran', arabic);
    if (!arabic.hasActiveEdition) return;

    const sahih = await retryQuranImportStep(
      'Saheeh International sync',
      async () => syncSahih(await createClient())
    );
    logImportResult('Saheeh International', sahih);

    const tafsir = await retryQuranImportStep('Ibn Kathir sync', async () =>
      syncIbnKathir(await createClient())
    );
    logImportResult('Ibn Kathir — Abridged', tafsir, 'sections');
  });
}

function logImportResult(
  edition: string,
  result: { withdrawn: boolean; ayat?: number },
  unit = 'ayat'
) {
  if (result.withdrawn) log.info(`${edition} was withdrawn upstream.`);
  else if (result.ayat)
    log.success(`Published ${result.ayat} ${edition} ${unit}.`);
  else log.info(`${edition} is current.`);
}
