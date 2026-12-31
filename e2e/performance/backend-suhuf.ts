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
import { positionKey } from '../../packages/suhuf/src/workspace/workspacePositionKey.js';
import { documentCitations, type NativeDocument } from '@muminbook/core';
import {
  studyAnnotations,
  studyDocument,
  studyLines,
  studyMatches,
  studyPassageText,
  studyFileFolders,
  studyHistoryEntries,
} from './suhuf-study-data.js';

// Use a generated database and an ephemeral listening port on this machine.
const mongoOrigin = 'mongodb://127.0.0.1:27028';
const dbName = 'muminbook_perf_' + randomUUID().replaceAll('-', '');
const studyMode = process.argv.includes('--study');
const output = studyMode
  ? 'test-results/backend-suhuf-study'
  : 'test-results/backend-suhuf';
const levels = [1, 2, 4];
// The API limits a single IP to 600 requests per minute. Keep the expanded
// workload in its own process and below that limit even with setup and warmup.
const iterations = studyMode ? 3 : 8;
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
const { ensureRootFolder } = await import('@muminbook/explorer-server');

const readingPositionKey = positionKey(['reading', 'indopak', 'surah', 1]);
const clients: APIRequestContext[] = [];
type Reader = {
  client: APIRequestContext;
  workspace: string;
  csrfToken: string;
  study?: { file: string; target: string; owner: string };
};
type Sample = {
  operation: string;
  milliseconds: number;
  status: number;
  expectedStatus: number;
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
  const reader: Reader = { client, workspace, csrfToken };
  if (studyMode) {
    await ensureRootFolder(user._id);
    const root = await mongoose
      .model('Resource')
      .findOne({ userId: user._id, path: 'my-files' })
      .lean();
    assert(root);
    await mongoose.model('Resource').insertMany(
      Array.from({ length: studyFileFolders }, (_, number) => ({
        userId: user._id,
        name: `Study folder ${number}`,
        path: `my-files/Study folder ${number}`,
        parent: root._id,
        type: 'folder',
      }))
    );
    const createFile = async (name: string) =>
      (
        await ok(
          await client.post('/resources', {
            headers,
            data: {
              name,
              type: 'file',
              fileFormat: 'document',
              path: 'my-files',
            },
          }),
          201
        )
      )._id as string;
    const file = await createFile('Benchmark notes');
    const target = await createFile('Supporting notes');
    await mongoose
      .model('Suhuf')
      .updateOne(
        { _id: workspace },
        { $set: { studyFileIds: [file, target] } }
      );
    const { citation } = await ok(
      await client.get('/suhuf/citations', {
        params: { workspaceId: workspace, source: 'indopak', uuid: 30 },
      })
    );
    const document = studyDocument();
    for (const block of document.content.content ?? [])
      for (const node of block.content ?? []) {
        if (node.type !== 'citation') continue;
        node.attrs = citation;
      }
    document.content.content![2].content!.at(-1)!.attrs = {
      address: { kind: 'document', fileId: target },
      label: 'Supporting notes',
    };
    const original = quranAyat[29].ayah;
    document.content.content!.push({
      type: 'quotation',
      attrs: { ...citation, original },
      content: [
        {
          type: 'paragraph',
          attrs: { id: randomUUID() },
          content: [{ type: 'text', text: original }],
        },
      ],
    });
    await ok(
      await client.patch(`/resources/${file}/content`, {
        headers,
        data: document,
      })
    );
    await mongoose.model('SuhufAnnotation').insertMany(
      Array.from({ length: studyAnnotations }, (_, i) => ({
        owner: user._id,
        workspaceId: workspace,
        ...citation.address,
        passage: String(i + 1),
        uuid: i + 1,
        label: `Benchmark annotation ${i + 1}`,
        selectedText: quranAyat[i].ayah,
        offset: 0,
        textOffset: 0,
        color: 'yellow',
        comment: `Benchmark comment ${i + 1}`,
      }))
    );
    reader.study = { file, target, owner: String(user._id) };
  }
  return reader;
}

async function measure(
  samples: Sample[],
  operation: string,
  send: () => Promise<APIResponse>,
  expectedStatus = 200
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
      expectedStatus,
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
      expectedStatus,
      bytes: body.length,
    });
    assert.equal(status, expectedStatus, operation);
    return JSON.parse(body.toString('utf8'));
  } finally {
    await response.dispose();
  }
}

async function studyAndSave(reader: Reader, round: number, samples: Sample[]) {
  const { client, workspace, csrfToken, study } = reader;
  assert(study);
  const headers = { 'X-CSRF-Token': csrfToken };
  const route = `/resources/${study.file}/content`;
  const uuid = 150 + round;
  const translation = await measure(samples, 'translation-page', () =>
    client.get('/books/sahih', {
      params: { atUuid: uuid, limit: 40, context: 'true' },
    })
  );
  assert.equal(translation.anchorUuid, uuid);
  assert(
    translation.data.some(
      (ayah) =>
        ayah.uuid === uuid && ayah.content.text === studyPassageText(uuid)
    )
  );
  const tafsir = await measure(samples, 'tafsir-page', () =>
    client.get('/books/ibn-kathir', {
      params: { atUuid: uuid, limit: 40, context: 'true' },
    })
  );
  assert(
    tafsir.data.some(
      (ayah) => ayah.uuid <= uuid && ayah.content.tafsir?.endUuid >= uuid
    )
  );
  const result = await measure(samples, 'file-search', () =>
    client.get('/resources/search', { params: { q: 'Benchmark notes' } })
  );
  assert(result.matches.some(({ _id }) => _id === study.file));
  const document: NativeDocument = await measure(samples, 'document-open', () =>
    client.get(route)
  );
  assert.equal(document.content.content?.length, studyLines + 1);
  const cited = await measure(samples, 'citation-lookup', () =>
    client.get('/suhuf/citations', {
      params: { workspaceId: workspace, source: 'indopak', uuid: 30 },
    })
  );
  assert(
    cited.files.filter(({ id }) => id === study.file).length >= studyMatches
  );
  assert(cited.files.every(({ id }) => id === study.file));
  const backlinks = await measure(samples, 'document-backlinks', () =>
    client.get(`/resources/${study.target}/backlinks`)
  );
  assert(backlinks.some(({ id }) => id === study.file));
  const firstText = document.content.content![0].content![0];
  firstText.text += ' Edited.';
  const saved: NativeDocument = await measure(samples, 'document-save', () =>
    client.patch(route, { headers, data: document })
  );
  assert.equal(saved.revision, document.revision + 1);
  const replacement = await measure(samples, 'replacement-lookup', () =>
    client.get('/suhuf/citations', {
      params: { workspaceId: workspace, source: 'indopak', uuid },
    })
  );
  saved.content.content!.at(-1)!.attrs!.replacement = replacement.citation;
  const repaired: NativeDocument = await measure(
    samples,
    'reference-repair',
    () => client.patch(route, { headers, data: saved })
  );
  assert.equal(repaired.revision, saved.revision + 1);
  assert(
    documentCitations(repaired.content).some(
      ({ citation }) =>
        'edition' in citation.address &&
        citation.address.passage === String(uuid)
    )
  );
  assert.equal(
    repaired.content.content!.at(-1)!.attrs!.original,
    quranAyat[29].ayah
  );
  const annotations = await measure(samples, 'annotation-page', () =>
    client.get('/suhuf/annotations', {
      params: { workspaceId: workspace, source: 'indopak' },
    })
  );
  assert.equal(annotations.items.length, 100);
  assert(annotations.nextCursor);
  const next = await measure(samples, 'annotation-next', () =>
    client.get('/suhuf/annotations', {
      params: {
        workspaceId: workspace,
        source: 'indopak',
        cursor: annotations.nextCursor,
      },
    })
  );
  assert.equal(next.items.length, 100);
  assert(
    next.items.every(
      ({ _id, owner }) => _id < annotations.nextCursor && owner === study.owner
    )
  );
  const annotation = await measure(
    samples,
    'annotation-create',
    () =>
      client.post('/suhuf/annotations', {
        headers,
        params: { workspaceId: workspace },
        data: {
          source: 'indopak',
          passage: uuid,
          selectedText: quranAyat[uuid - 1].ayah,
          textOffset: 0,
          color: 'yellow',
          comment: 'Benchmark private note',
        },
      }),
    201
  );
  const edited = await measure(samples, 'annotation-edit', () =>
    client.patch(`/suhuf/annotations/${annotation._id}`, {
      headers,
      params: { workspaceId: workspace },
      data: { comment: 'Revised private note' },
    })
  );
  assert.equal(edited.comment, 'Revised private note');
  assert.equal(edited.selectedText, annotation.selectedText);
  const deleted = await measure(samples, 'annotation-delete', () =>
    client.delete(`/suhuf/annotations/${annotation._id}`, {
      headers,
      params: { workspaceId: workspace },
    })
  );
  assert.equal(deleted.deleted, true);
  const history = {
    cursor: studyHistoryEntries - 1,
    entries: Array.from({ length: studyHistoryEntries }, (_, index) => ({
      source: { kind: 'book', source: 'indopak', name: 'Quran' },
      position: { id: `ayah-${index + uuid}`, uuid: index + uuid, offset: 0 },
    })),
  };
  await measure(samples, 'history-save', () =>
    client.patch(`/suhuf/${workspace}/config`, {
      headers,
      data: { connectionHistory: history },
    })
  );
  const after = await measure(samples, 'history-readback', () =>
    client.get(`/suhuf/${workspace}`)
  );
  assert.deepEqual(after.config.connectionHistory, history);
  const copied = await measure(samples, 'file-copy', () =>
    client.post(`/resources/${study.file}/copy`, {
      headers,
      data: { destinationPath: 'my-files' },
    })
  );
  const copyId = copied.copiedResource._id as string;
  assert(copyId && copyId !== study.file);
  const copyRoute = `/resources/${copyId}`;
  await measure(samples, 'file-rename', () =>
    client.patch(`${copyRoute}/rename`, {
      headers,
      data: { name: 'Benchmark practice copy' },
    })
  );
  await measure(samples, 'file-move', () =>
    client.patch(`${copyRoute}/move`, {
      headers,
      data: { destinationPath: 'my-files/Study folder 1' },
    })
  );
  await measure(samples, 'file-trash', () =>
    client.patch(`${copyRoute}/trash`, { headers })
  );
  await measure(samples, 'file-restore', () =>
    client.patch(`${copyRoute}/restore`, { headers })
  );
  const restored = await mongoose.model('Resource').findById(copyId).lean();
  assert(
    restored &&
      !restored.deleted &&
      restored.documentContent.content.content.length === studyLines + 1
  );
  await measure(samples, 'file-delete', () =>
    client.delete(copyRoute, { headers })
  );
  assert(!(await mongoose.model('Resource').exists({ _id: copyId })));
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
  if (studyMode) {
    const { default: initBooks } =
      await import('../../packages/backend/src/features/books/seed/initBooks.js');
    await initBooks();
    const { SAHIH_SYNC_STATE_ID, IBN_KATHIR_SYNC_STATE_ID } =
      await import('../../packages/backend/src/features/books/models/quran-sync.model.js');
    const { SyncedQuranTranslationModel } =
      await import('../../packages/backend/src/features/books/models/synced-quran-translation.model.js');
    const { SyncedTafsirModel } =
      await import('../../packages/backend/src/features/books/models/synced-tafsir.model.js');
    await SyncedQuranTranslationModel.insertMany(
      quranAyat.map(({ uuid }) => ({
        uuid,
        generation,
        text: studyPassageText(uuid),
        sourceText: studyPassageText(uuid),
        footnotes: [],
      }))
    );
    await SyncedTafsirModel.insertMany(
      quranAyat.map(({ uuid, surahId, sno }) => ({
        uuid,
        endUuid: uuid,
        generation,
        passageId: uuid,
        from: `${surahId}:${sno}`,
        to: `${surahId}:${sno}`,
        text: `<p>${studyPassageText(uuid)}</p>`,
      }))
    );
    for (const _id of [SAHIH_SYNC_STATE_ID, IBN_KATHIR_SYNC_STATE_ID])
      await QuranSyncStateModel.create({
        _id,
        generation,
        revision: generation,
        syncToken: generation,
        syncedAt: new Date(),
      });
  }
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
  const workload = studyMode ? studyAndSave : readAndSave;
  await workload(readers[0], 0, []);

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
            await workload(reader, round, phase.samples);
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
          workflow: studyMode ? 'suhuf-study-api' : 'suhuf-local-api',
          platform: process.platform,
          node: process.version,
          quranFixtureAyat: quranAyat.length,
          iterations,
          ...(studyMode && {
            fixture: {
              bookPassages: quranAyat.length,
              documentLines: studyLines + 1,
              annotations: studyAnnotations,
              fileTreeFolders: studyFileFolders,
              historyEntries: studyHistoryEntries,
            },
          }),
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
        failed: samples.filter(
          (sample) => sample.status !== sample.expectedStatus
        ).length,
      };
    })
  );
}
