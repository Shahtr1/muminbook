import { QuranDivisionType } from '@muminbook/core';
import { QueryClient } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import transport from '@muminbook/web/transport';
import { prepareSuhuf } from '../prepareSuhuf';
import type { Suhuf } from '../types';

vi.mock('@muminbook/web/transport', () => ({ default: { get: vi.fn() } }));
vi.mock('../components/panels/EditorViewPanel', () => {
  loadEditor();
  return { default: () => null };
});
const { loadEditor } = vi.hoisted(() => ({ loadEditor: vi.fn() }));

const session: Suhuf = {
  _id: 'notes',
  title: 'Notes',
  config: {
    panels: [
      {
        direction: 'left',
        active: true,
        fileType: 'reading',
        source: 'uthmani',
        division: { divisionType: QuranDivisionType.Juz, divisionNumber: 3 },
      },
      {
        direction: 'right',
        active: false,
        fileType: 'user',
        source: 'my-files/draft.txt',
      },
    ],
  },
};
const get = vi.mocked(transport.get);
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

function serveWorkspace(workspace: Suhuf) {
  get.mockImplementation(async (path) => {
    if (path === '/suhuf/notes') return workspace as never;
    if (path === '/books/uthmani')
      return {
        data: [{ uuid: 123, content: { text: 'Reading fixture' } }],
        nextCursor: null,
        prevCursor: null,
        hasNext: false,
        hasPrevious: false,
      } as never;
    return [] as never;
  });
}

afterEach(() => {
  queryClient.clear();
  vi.clearAllMocks();
});

it('prepares the visible reading and reuses the cached workspace and first page', async () => {
  serveWorkspace(session);
  await prepareSuhuf(queryClient, 'notes');

  expect(get).toHaveBeenCalledWith(
    '/books/uthmani',
    expect.objectContaining({
      params: expect.objectContaining({
        divisionType: 'juz',
        divisionNumber: 3,
        category: 'quran',
        limit: 40,
      }),
    })
  );
  expect(queryClient.getQueryData(['suhuf', 'notes'])).toEqual(session);
  expect(queryClient.getQueryData(['readings'])).toEqual([]);
  expect(queryClient.getQueryData(['juzList'])).toEqual([]);
  expect(queryClient.getQueryData(['surahs'])).toEqual([]);
  expect(queryClient.getQueryData(['quran-structure'])).toEqual([]);
  expect(loadEditor).not.toHaveBeenCalled();

  get.mockClear();
  await prepareSuhuf(queryClient, 'notes');
  expect(get).not.toHaveBeenCalled();
});

it('loads the editor when the second panel is visible in split mode', async () => {
  serveWorkspace({
    ...session,
    config: { ...session.config, layout: { isSplit: true } },
  });
  await prepareSuhuf(queryClient, 'notes');
  expect(loadEditor).toHaveBeenCalledOnce();
});

it('reports a failed workspace request so the shell can fall back', async () => {
  const offline = new Error('Workspace unavailable');
  get.mockImplementation(async (path) => {
    if (path === '/suhuf/notes') throw offline;
    return [] as never;
  });

  await expect(prepareSuhuf(queryClient, 'notes')).rejects.toBe(offline);
  expect(get).not.toHaveBeenCalledWith('/books/uthmani', expect.anything());
});
