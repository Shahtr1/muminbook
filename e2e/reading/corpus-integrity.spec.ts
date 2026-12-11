import { expect, test, type APIRequestContext } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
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
  data: { uuid: number; content: { text: string } }[];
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
  edition: { folder: string; source: string; category: string },
  backward: boolean
) {
  const canonical = readEdition(edition.folder);
  const limit = 100;
  let checked = 0;
  let cursor = backward ? canonical.length + 1 : 0;
  const cursorParam = backward ? 'beforeUuid' : 'afterUuid';
  const route = `/books/${edition.source}`;
  while (checked < canonical.length) {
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
    const expected = backward
      ? canonical.slice(Math.max(0, cursor - limit - 1), cursor - 1)
      : canonical.slice(cursor, cursor + limit);
    expect(page.data.map(({ uuid }) => uuid)).toEqual(
      expected.map(({ uuid }) => uuid)
    );
    expect(
      page.data.flatMap(({ uuid, content }, index) =>
        content.text === expected[index].ayah ? [] : [uuid]
      ),
      'Ayah IDs where the API text differs from the bundled edition'
    ).toEqual([]);
    const nextCursor = backward ? page.prevCursor : page.nextCursor;
    expect(nextCursor).toBe(
      backward ? expected[0].uuid : expected.at(-1)?.uuid
    );
    checked += expected.length;
    expect(backward ? page.hasPrevious : page.hasNext).toBe(
      checked < canonical.length
    );
    cursor = nextCursor!;
  }
}

for (const edition of [
  { folder: 'quran', source: 'uthmani', category: 'quran' },
  { folder: 'sahih-international', source: 'sahih', category: 'translation' },
]) {
  test(`${edition.source} serves every bundled ayah verbatim in both paging directions`, async ({
    request,
  }) => {
    test.setTimeout(120_000);
    await Promise.all([
      verifyPages(request, edition, false),
      verifyPages(request, edition, true),
    ]);
  });
}

test('serves the same book data through released client routes', async ({
  request,
}) => {
  for (const [current, legacy] of [
    ['/books', '/readings'],
    ['/books/surahs', '/surahs'],
    ['/books/juz', '/juz'],
    ['/books/quran-structure', '/readings/quran-structure'],
    ['/books/uthmani?limit=2', '/readings/uthmani?limit=2'],
  ]) {
    const [newResponse, oldResponse] = await Promise.all([
      request.get(apiOrigin + current),
      request.get(apiOrigin + legacy),
    ]);
    expect(newResponse.status(), `GET ${current}`).toBe(200);
    expect(oldResponse.status(), `GET ${legacy}`).toBe(200);
    expect(await oldResponse.json()).toEqual(await newResponse.json());
  }
});
