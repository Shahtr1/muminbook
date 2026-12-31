import { IBN_KATHIR_SOURCE, QURAN_AYAH_COUNT } from '@muminbook/core';
import type {
  AyahContent,
  ReadingPage,
  ReadingParams,
  Surah,
} from '@muminbook/web/reading/types';
import API from '@muminbook/web/transport';
import { enqueueAndroidDownload } from '../../platform/android/androidDownloadQueue';
import { androidDownloadNotification } from '../../platform/android/androidDownloadNotifications';
import {
  readAndroidReadingData,
  removeAndroidReadingData,
  writeAndroidReadingData,
} from '../../platform/android/androidReadingDatabase';

export const protectedBooks = ['indopak', 'sahih'] as const;
export const offlineBookSources = [
  ...protectedBooks,
  IBN_KATHIR_SOURCE,
] as const;
export type OfflineBookSource = (typeof offlineBookSources)[number];
export const offlineBookNames: Record<OfflineBookSource, string> = {
  indopak: 'Arabic Quran',
  sahih: 'Saheeh International',
  [IBN_KATHIR_SOURCE]: 'Ibn Kathir — Abridged',
};

export interface OfflineEdition {
  source: OfflineBookSource;
  revision: string;
  copy: string;
  starts: number[];
  surahs: Surah[];
  checkedAt: number;
  previousCopy?: string;
}

const bookKey = (source: OfflineBookSource) => `book:${source}:`;
const editionKey = (source: OfflineBookSource) => `edition:${source}`;
const pageKey = (edition: Pick<OfflineEdition, 'source' | 'copy'>) =>
  `${bookKey(edition.source)}${edition.copy}:`;
const transfers = new Map<
  OfflineBookSource,
  Promise<OfflineEdition | undefined>
>();
type TransferStatus =
  { queued: true } | { progress: number } | { failed: true };
let transferStatus: Partial<Record<OfflineBookSource, TransferStatus>> = {};
const transferListeners = new Set<() => void>();
export const editionRefreshInterval = 24 * 60 * 60 * 1000;

export function subscribeToOfflineTransfers(listener: () => void) {
  transferListeners.add(listener);
  return () => {
    transferListeners.delete(listener);
  };
}

export const getOfflineTransfers = () => transferStatus;

function setTransfer(source: OfflineBookSource, status?: TransferStatus) {
  transferStatus = { ...transferStatus, [source]: status };
  transferListeners.forEach((listener) => listener());
}

export function isOfflineBookSource(
  source: string
): source is OfflineBookSource {
  return offlineBookSources.some((item) => item === source);
}

export const readOfflineEdition = (source: OfflineBookSource) =>
  readAndroidReadingData<OfflineEdition>(editionKey(source));

export async function listOfflineEditions() {
  return (await Promise.all(offlineBookSources.map(readOfflineEdition))).filter(
    (edition): edition is OfflineEdition => Boolean(edition)
  );
}

export function saveOfflineEdition(
  source: OfflineBookSource,
  requested = false
) {
  const pending = transfers.get(source);
  if (pending) return pending;
  setTransfer(source, { queued: true });
  const notification = androidDownloadNotification(
    `book:${source}`,
    offlineBookNames[source]
  );
  let started = false;
  const next = enqueueAndroidDownload(() => {
    setTransfer(source, { progress: 0 });
    return downloadEdition(
      source,
      async () => {
        started = true;
        if (requested) await notification.requestPermission();
        notification.progress();
      },
      (fraction) => {
        const progress = Math.min(0.99, fraction);
        setTransfer(source, { progress });
        notification.progress(progress);
      }
    );
  })
    .then(
      (edition) => {
        if (started) notification.finish(true);
        setTransfer(source);
        return edition;
      },
      (error: unknown) => {
        if (started) notification.finish(false);
        setTransfer(source, { failed: true });
        throw error;
      }
    )
    .finally(() => transfers.delete(source));
  transfers.set(source, next);
  return next;
}

async function downloadEdition(
  source: OfflineBookSource,
  start: () => Promise<void>,
  onProgress?: (progress: number) => void
) {
  const previous = await readOfflineEdition(source);
  const endpoint = `/books/offline/${source}`;
  const { revision } = await API.get<{ revision: string | null }>(
    `${endpoint}/revision`
  );
  if (revision === null) {
    await removeAndroidReadingData(editionKey(source));
    await removeAndroidReadingData(bookKey(source));
    return;
  }
  if (previous?.revision === revision) {
    const checked = { ...previous, checkedAt: Date.now() };
    await writeAndroidReadingData(editionKey(source), checked);
    return checked;
  }

  await start();
  const copy = encodeURIComponent(revision);
  const prefix = pageKey({ source, copy });
  const surahs = await API.get<Surah[]>('/books/offline/surahs');
  const passages = surahs.flatMap(({ _id, uuid, totalAyat }, index) => {
    if (uuid !== index + 1 || !Number.isInteger(totalAyat) || totalAyat < 1) {
      throw new Error('The surah list is incomplete');
    }
    return Array.from({ length: totalAyat }, (_, ayah) => ({
      id: _id,
      number: ayah + 1,
    }));
  });
  if (surahs.length !== 114 || passages.length !== QURAN_AYAH_COUNT) {
    throw new Error('The surah list is incomplete');
  }

  const starts: number[] = [];
  let afterUuid = 0;
  // A previous interruption may have left unpublished pages for this revision.
  await removeAndroidReadingData(prefix);
  try {
    while (afterUuid < QURAN_AYAH_COUNT) {
      const page = await API.get<ReadingPage>(`${endpoint}/page`, {
        params: { revision, afterUuid },
      });
      let cursor = afterUuid;
      for (const item of page.data) {
        const expected = passages[cursor];
        const coverage = item.content?.tafsir;
        const end = coverage?.endUuid ?? item.uuid;
        if (
          !expected ||
          item.uuid !== cursor + 1 ||
          item.surahId !== expected.id ||
          item.ayahNumber !== expected.number ||
          !Number.isInteger(end) ||
          end < item.uuid ||
          end > QURAN_AYAH_COUNT ||
          (source === IBN_KATHIR_SOURCE) !== Boolean(coverage) ||
          typeof item.content?.text !== 'string' ||
          ((!coverage || coverage.passageId !== undefined) &&
            !item.content.text.trim())
        )
          throw new Error('The book edition is incomplete');
        cursor = end;
      }
      if (
        cursor <= afterUuid ||
        page.nextCursor !== cursor ||
        page.hasNext !== cursor < QURAN_AYAH_COUNT
      ) {
        throw new Error('The book edition is incomplete');
      }
      starts.push(afterUuid + 1);
      await writeAndroidReadingData(`${prefix}${afterUuid + 1}`, page.data);
      afterUuid = cursor;
      onProgress?.(cursor / QURAN_AYAH_COUNT);
    }
    const edition = {
      source,
      revision,
      copy,
      starts,
      surahs,
      checkedAt: Date.now(),
      previousCopy: previous?.copy,
    };
    await writeAndroidReadingData(editionKey(source), edition);
    if (previous?.previousCopy && previous.previousCopy !== copy) {
      await removeAndroidReadingData(
        pageKey({ source, copy: previous.previousCopy })
      ).catch(() => undefined);
    }
    return edition;
  } catch (error) {
    await removeAndroidReadingData(prefix).catch(() => undefined);
    throw error;
  }
}

export async function finishOfflineEditionTransfer(source: OfflineBookSource) {
  await transfers.get(source)?.catch(() => undefined);
}

export function offlineSurahStart(surahs: Surah[], number: number) {
  return (
    1 +
    surahs.slice(0, number - 1).reduce((sum, surah) => sum + surah.totalAyat, 0)
  );
}

export async function readOfflinePassages(
  edition: OfflineEdition,
  params: ReadingParams
) {
  const {
    beforeUuid,
    afterUuid,
    atUuid,
    divisionNumber = 1,
    limit = 40,
  } = params;
  const anchor = atUuid ?? offlineSurahStart(edition.surahs, divisionNumber);
  const seek =
    beforeUuid !== undefined
      ? beforeUuid - 1
      : afterUuid !== undefined
        ? afterUuid + 1
        : anchor;
  const starts = edition.starts;
  let index = starts.length - 1;
  while (index >= 0 && starts[index] > seek) index -= 1;
  const prefix = pageKey(edition);
  type Entry = AyahContent;
  const end = (entry: Entry) => entry.content.tafsir?.endUuid ?? entry.uuid;
  const data: Entry[] = [];
  while (index >= 0 && index < starts.length && data.length < limit) {
    const entries = await readAndroidReadingData<Entry[]>(
      `${prefix}${starts[index]}`
    );
    if (!entries?.length) throw new Error('Offline book data is missing');
    if (beforeUuid !== undefined) {
      data.unshift(...entries.filter((item) => end(item) < beforeUuid));
      index -= 1;
    } else {
      data.push(...entries.filter((item) => end(item) >= seek));
      index += 1;
    }
  }
  const page =
    beforeUuid !== undefined ? data.slice(-limit) : data.slice(0, limit);
  const first = page[0]?.uuid;
  const last = page.at(-1);
  if (first === undefined || !last)
    throw new Error('Offline book data is missing');
  return {
    data: page,
    prevCursor: first,
    nextCursor: end(last),
    hasPrevious: first > 1,
    hasNext: end(last) < QURAN_AYAH_COUNT,
    ...(beforeUuid === undefined && afterUuid === undefined
      ? { anchorUuid: first }
      : {}),
  } satisfies ReadingPage;
}
