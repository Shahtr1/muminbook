import { expect, test, type APIRequestContext } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { QURAN_AYAH_COUNT } from '../../packages/platform/core/src/quran';
import { apiMutation } from '../auth/api-mutation';

const apiOrigin = 'http://localhost:4005';

test.beforeEach(async ({ request }) => {
  // Renew the setup session's access cookie, which can expire during a full run.
  const response = await apiMutation(
    request,
    'POST',
    `${apiOrigin}/auth/refresh`
  );
  expect(response.status(), 'Corpus API session refresh').toBe(200);
});

type BundledAyah = { uuid: number; ayah: string };
type ReadingPage = {
  data: {
    uuid: number;
    content: { text: string; script?: string };
    words?: { text: string }[];
  }[];
  nextCursor: number | null;
  prevCursor: number | null;
  hasNext: boolean;
  hasPrevious: boolean;
};

function readEdition(folder: string): BundledAyah[] {
  const directory = new URL(
    `../../packages/backend/json/${folder}/`,
    import.meta.url
  );
  return readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .flatMap(
      (file) =>
        JSON.parse(
          readFileSync(new URL(file, directory), 'utf8')
        ) as BundledAyah[]
    );
}

async function verifyPages(
  request: APIRequestContext,
  edition: { folder?: string; source: string; category: string },
  backward: boolean
) {
  const canonical = edition.folder && readEdition(edition.folder);
  const limit = 100;
  let checked = 0;
  let cursor = backward ? QURAN_AYAH_COUNT + 1 : 0;
  const cursorParam = backward ? 'beforeUuid' : 'afterUuid';
  const route = `/books/${edition.source}`;
  while (checked < QURAN_AYAH_COUNT) {
    const response = await request.get(apiOrigin + route, {
      params: {
        category: edition.category,
        limit,
        [cursorParam]: cursor,
      },
    });
    expect(
      response.status(),
      `GET ${route} with ${cursorParam}=${cursor}`
    ).toBe(200);
    const page: ReadingPage = await response.json();
    const first = backward ? Math.max(1, cursor - limit) : cursor + 1;
    const last = backward
      ? cursor - 1
      : Math.min(QURAN_AYAH_COUNT, cursor + limit);
    const expected = Array.from(
      { length: last - first + 1 },
      (_, index) => first + index
    );
    expect(page.data.map(({ uuid }) => uuid)).toEqual(expected);
    expect(
      page.data.flatMap(({ uuid, content, words }) => {
        const matches = canonical
          ? content.text === canonical[uuid - 1].ayah
          : content.script === 'indopak-nastaleeq' &&
            Boolean(words?.length) &&
            content.text === words?.map(({ text }) => text).join(' ');
        return matches ? [] : [uuid];
      }),
      'Ayah IDs with incomplete or unexpected text'
    ).toEqual([]);
    const nextCursor = backward ? page.prevCursor : page.nextCursor;
    expect(nextCursor).toBe(backward ? first : last);
    checked += expected.length;
    expect(backward ? page.hasPrevious : page.hasNext).toBe(
      checked < QURAN_AYAH_COUNT
    );
    cursor = nextCursor!;
  }
}

for (const edition of [
  { source: 'uthmani', category: 'quran' },
  { folder: 'sahih-international', source: 'sahih', category: 'translation' },
]) {
  test(`${edition.source} serves complete, ordered text in both paging directions`, async ({
    request,
  }) => {
    test.setTimeout(120_000);
    await Promise.all([
      verifyPages(request, edition, false),
      verifyPages(request, edition, true),
    ]);
  });
}
