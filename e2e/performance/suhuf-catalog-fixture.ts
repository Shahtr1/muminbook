import type { Page } from '@playwright/test';
import {
  hadithCollectionIds,
  type HadithEntry,
  type HadithCollection,
} from '@muminbook/core';
import { booksCatalog } from '../../packages/backend/src/features/books/seed/booksCatalog';
import { mockStudy } from './suhuf-study-fixture';

export const catalog = booksCatalog.map((book, index) => ({
  ...book,
  order: index + 1,
  readingStatus: 'ready',
}));
export const hadithPageSize = 32;
export const hadithCollectionSize = 96;
export const hadithLatencyMs = 150;
export const searchTitle = 'Benchmark search target';
export const searchNumber = 50;

export function hadithTitle(source: string, number: number) {
  return number === searchNumber
    ? searchTitle
    : `${source} benchmark hadith ${number}`;
}

function collectionEntries(
  source: HadithCollection,
  index: number
): HadithEntry[] {
  return Array.from({ length: hadithCollectionSize }, (_, offset) => {
    const number = offset + 1;
    const id = 10_000 + index * hadithCollectionSize + offset;
    return {
      id,
      ar: {
        title: `مدخل اختباري ${number}`,
        text: 'نص اصطناعي لأغراض الاختبار فقط.',
        grade: 'صحيح',
        attribution: '',
        explanation: '',
        lessons: [],
      },
      en: {
        title: hadithTitle(source, number),
        text: 'Synthetic reader fixture. '.repeat(8).trimEnd(),
        grade: 'Authentic hadith',
        attribution: '',
        explanation: 'Benchmark explanation. '.repeat(24).trimEnd(),
        lessons: ['Synthetic lesson for the benchmark.'],
      },
      englishStatus: 'available',
      grade: 'sahih',
      topics: [],
      reference: 'Benchmark reference',
      collections: [{ source, number: String(number) }],
      editions: {
        ar: `hadeethenc:ar:${id}:fixture`,
        en: `hadeethenc:en:${id}:fixture`,
      },
    };
  });
}

export async function mockCatalog(page: Page, appOrigin: string) {
  const study = await mockStudy(page, appOrigin);
  study.config.panels!.splice(1);
  study.config.layout = { isSplit: false, isBottomTabOpen: false };
  const entries = new Map(
    hadithCollectionIds.map((id, index) => [id, collectionEntries(id, index)])
  );
  const requests = {
    catalog: 0,
    hadithLists: 0,
    hadithPages: 0,
    hadithDetails: 0,
  };
  await page.route('http://127.0.0.1:4179/**', async (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    if (pathname === '/books') {
      requests.catalog++;
      return route.fulfill({ json: catalog });
    }
    if (pathname === '/user') {
      return route.fulfill({
        json: {
          _id: 'reader',
          name: 'Reader',
          email: 'reader@example.test',
          roles: ['user'],
          productLimits: { maxSuhufFileTabs: catalog.length },
        },
      });
    }
    const [, , kind, source, entryId] = pathname.split('/');
    const collection =
      kind === 'hadith' ? entries.get(source as HadithCollection) : undefined;
    if (!collection) return route.fallback();

    await new Promise((resolve) => setTimeout(resolve, hadithLatencyMs));
    if (entryId) {
      requests.hadithDetails++;
      const entry = collection.find(({ id }) => id === Number(entryId));
      return entry
        ? route.fulfill({ json: entry })
        : route.fulfill({ status: 404, json: {} });
    }

    const search = searchParams.get('search')?.toLowerCase();
    const matches = search
      ? collection.filter(({ en }) => en?.title.toLowerCase().includes(search))
      : collection;
    const after = searchParams.get('after');
    const index = after
      ? matches.findIndex(({ id }) => id === Number(after))
      : -1;
    if (
      after &&
      (index < 0 ||
        matches[index].collections[0].number !== searchParams.get('afterRef'))
    )
      return route.fulfill({
        status: 400,
        json: { message: 'Invalid hadith cursor' },
      });
    requests.hadithLists++;
    if (after) requests.hadithPages++;
    const items = matches.slice(index + 1, index + 1 + hadithPageSize);
    const next =
      index + 1 + items.length < matches.length ? items.at(-1) : undefined;
    return route.fulfill({
      json: {
        items,
        next: next?.id ?? null,
        nextReference: next?.collections[0].number ?? null,
      },
    });
  });
  return { requests, bookPages: study.bookPages };
}
