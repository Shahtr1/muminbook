import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { monitorEventLoopDelay, performance } from 'node:perf_hooks';
import {
  request,
  type APIRequestContext,
  type APIResponse,
} from '@playwright/test';
import mongoose from 'mongoose';
import cron from 'node-cron';
import { quranAyat } from '../../packages/backend/src/features/books/__tests__/fixtures/quran-ayat.js';
import { positionKey } from '../../packages/suhuf/src/workspacePositionKey.js';

// Use a generated database and an ephemeral listening port on this machine.
const mongoOrigin = 'mongodb://127.0.0.1:27028';
const dbName = 'muminbook_perf_' + randomUUID().replaceAll('-', '');
const output = 'test-results/backend-suhuf';
const levels = [1, 2, 4];
const iterations = 8;
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = `${mongoOrigin}/${dbName}`;
delete process.env.RENDER;
await import('../../packages/backend/src/config/loadEnv.js');

const { default: app } = await import('../../packages/backend/src/app.js');
const { default: User } =
  await import('../../packages/backend/src/features/account/models/user.model.js');
const { default: GenderType } =
  await import('../../packages/backend/src/features/account/genderType.js');
const { default: Role } =
  await import('../../packages/backend/src/features/auth/models/role.model.js');
const { default: RoleType } =
  await import('../../packages/backend/src/features/auth/roleType.js');
const { default: UserRole } =
  await import('../../packages/backend/src/features/auth/models/user-role.model.js');
const { default: initQuranCatalogs } =
  await import('../../packages/backend/src/features/books/seed/initQuranCatalogs.js');
const { QURAN_SYNC_STATE_ID, QuranSyncStateModel, SyncedQuranAyahModel } =
  await import('../../packages/backend/src/features/books/models/quran-sync.model.js');

const readingPositionKey = positionKey(['reading', 'indopak', 'surah', 1]);
const clients: APIRequestContext[] = [];
type Reader = {
  client: APIRequestContext;
  workspace: string;
  csrfToken: string;
};
type Sample = {
  operation: string;
  milliseconds: number;
  status: number;
  bytes: number;
};
const phases: {
  concurrentReaders: number;
  completed: boolean;
  durationMs: number;
  eventLoopP95Ms: number;
  samples: Sample[];
}[] = [];

async function ok(response: APIResponse, status = 200) {
  try {
    assert.equal(response.status(), status, response.url());
    return await response.json();
  } finally {
    await response.dispose();
  }
}

async function seedReader(
  baseURL: string,
  index: number,
  roleId: mongoose.Types.ObjectId
): Promise<Reader> {
  const email = `reader-${index}@example.test`;
  const password = randomUUID();
  const user = await User.create({
    firstname: 'Sample',
    lastname: 'Reader',
    dateOfBirth: new Date('1990-01-01'),
    gender: GenderType.Male,
    email,
    password,
    verified: true,
  });
  await UserRole.create({ userId: user._id, roleId });
  const client = await request.newContext({ baseURL, timeout: 10000 });
  clients.push(client);
  const { csrfToken } = await ok(
    await client.get('/auth/csrf', {
      headers: { 'X-CSRF-Token': 'fetch' },
    })
  );
  const headers = { 'X-CSRF-Token': csrfToken };
  await ok(
    await client.post('/auth/login', { data: { email, password }, headers })
  );
  const { suhufId: workspace } = await ok(
    await client.post('/suhuf', {
      data: { title: `Benchmark reader ${index}` },
      headers,
    }),
    201
  );
  return { client, workspace, csrfToken };
}

async function measure(
  samples: Sample[],
  operation: string,
  send: () => Promise<APIResponse>
) {
  const start = performance.now();
  let response: APIResponse;
  try {
    response = await send();
  } catch (error) {
    samples.push({
      operation,
      milliseconds: performance.now() - start,
      status: 0,
      bytes: 0,
    });
    throw error;
  }
  try {
    const body = await response.body();
    const status = response.status();
    samples.push({
      operation,
      milliseconds: performance.now() - start,
      status,
      bytes: body.length,
    });
    assert.equal(status, 200, operation);
    return JSON.parse(body.toString('utf8'));
  } finally {
    await response.dispose();
  }
}

async function readAndSave(
  { client, workspace, csrfToken }: Reader,
  round: number,
  samples: Sample[]
) {
  const route = `/suhuf/${workspace}`;
  const current = await measure(samples, 'workspace-open', () =>
    client.get(route)
  );
  assert.equal(current._id, workspace);

  function checkPage(
    page: { data: { uuid: number; content: { text: string } }[] },
    first: number,
    count: number
  ) {
    assert.deepEqual(
      page.data.map((ayah) => ayah.uuid),
      Array.from({ length: count }, (_, index) => first + index)
    );
    for (const ayah of page.data)
      assert.equal(ayah.content.text, quranAyat[ayah.uuid - 1].ayah);
  }
  const page = await measure(samples, 'quran-initial', () =>
    client.get('/books/indopak', {
      params: { limit: 40 },
    })
  );
  checkPage(page, 1, 40);
  assert.equal(page.nextCursor, 40);
  const next = await measure(samples, 'quran-next', () =>
    client.get('/books/indopak', {
      params: { limit: 80, afterUuid: page.nextCursor },
    })
  );
  checkPage(next, 41, 80);

  const uuid = 150 + round;
  const anchor = await measure(samples, 'quran-ayah-jump', () =>
    client.get('/books/indopak', {
      params: { limit: 40, atUuid: uuid, context: 'true' },
    })
  );
  assert.equal(anchor.anchorUuid, uuid);
  checkPage(anchor, uuid - 12, 52);

  const saved = { id: `ayah-${uuid}`, uuid, word: 0, offset: round };
  await measure(samples, 'workspace-save', () =>
    client.patch(`${route}/config`, {
      data: { positions: { [readingPositionKey]: saved } },
      headers: { 'X-CSRF-Token': csrfToken },
    })
  );
  const after = await measure(samples, 'workspace-readback', () =>
    client.get(route)
  );
  assert.deepEqual(after.config.positions[readingPositionKey], saved);
}

await mkdir(output, { recursive: true });
const server = app.listen(0, '127.0.0.1');
let ownsDatabase = false;
try {
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.listCollections();
  ownsDatabase = true;
  await initQuranCatalogs();
  const generation = 'local-suhuf-benchmark';
  await SyncedQuranAyahModel.insertMany(
    quranAyat.map((ayah) => ({
      ...ayah,
      generation,
      words: [{ position: 1, text: ayah.ayah, char_type_name: 'word' }],
    }))
  );
  await QuranSyncStateModel.create({
    _id: QURAN_SYNC_STATE_ID,
    generation,
    revision: generation,
    syncToken: generation,
    syncedAt: new Date(),
  });
  const role = await Role.create({ type: RoleType.User });
  const address = server.address();
  assert(address && typeof address !== 'string');
  const baseURL = `http://127.0.0.1:${address.port}`;
  const readers = await Promise.all(
    Array.from({ length: Math.max(...levels) }, (_, index) =>
      seedReader(baseURL, index, role._id)
    )
  );
  const foreign = readers[1];
  await ok(await foreign.client.get('/admin/superboard/performance'), 403);
  const foreignRoute = `/suhuf/${readers[0].workspace}`;
  await ok(await foreign.client.get(foreignRoute), 404);
  await ok(
    await foreign.client.patch(`${foreignRoute}/config`, {
      data: { layout: { sidebarWidth: 210 } },
      headers: { 'X-CSRF-Token': foreign.csrfToken },
    }),
    404
  );
  await readAndSave(readers[0], 0, []);

  for (const concurrentReaders of levels) {
    const phase = {
      concurrentReaders,
      completed: false,
      durationMs: 0,
      eventLoopP95Ms: 0,
      samples: [] as Sample[],
    };
    phases.push(phase);
    const delay = monitorEventLoopDelay({ resolution: 10 });
    delay.enable();
    const start = performance.now();
    try {
      const results = await Promise.allSettled(
        readers.slice(0, concurrentReaders).map(async (reader) => {
          for (let round = 1; round <= iterations; round++)
            await readAndSave(reader, round, phase.samples);
        })
      );
      for (const result of results)
        if (result.status === 'rejected') throw result.reason;
      phase.completed = true;
    } finally {
      phase.durationMs = performance.now() - start;
      delay.disable();
      phase.eventLoopP95Ms = delay.percentile(95) / 1e6;
    }
  }
} finally {
  await Promise.allSettled(clients.map((client) => client.dispose()));
  await new Promise<void>((resolve) => server.close(() => resolve()));
  for (const task of cron.getTasks().values()) task.stop();
  try {
    if (
      ownsDatabase &&
      mongoose.connection.readyState === 1 &&
      mongoose.connection.name === dbName
    ) {
      await mongoose.connection.dropDatabase();
    }
  } finally {
    await mongoose.disconnect();
    await writeFile(
      `${output}/report.json`,
      JSON.stringify(
        {
          version: 1,
          workflow: 'suhuf-local-api',
          platform: process.platform,
          node: process.version,
          quranFixtureAyat: quranAyat.length,
          iterations,
          phases,
        },
        null,
        2
      )
    );
  }
}

for (const phase of phases) {
  const groups = Map.groupBy(phase.samples, (sample) => sample.operation);
  console.log(
    `\n${phase.concurrentReaders} concurrent readers, ${phase.samples.length} requests`
  );
  console.table(
    [...groups].map(([operation, samples]) => {
      const times = samples
        .map((sample) => sample.milliseconds)
        .sort((a, b) => a - b);
      const percentile = (ratio: number) =>
        Math.round(times[Math.ceil(times.length * ratio) - 1] * 10) / 10;
      return {
        operation,
        requests: samples.length,
        p50Ms: percentile(0.5),
        p95Ms: percentile(0.95),
        throttled: samples.filter((sample) => sample.status === 429).length,
        failed: samples.filter((sample) => sample.status !== 200).length,
      };
    })
  );
}
