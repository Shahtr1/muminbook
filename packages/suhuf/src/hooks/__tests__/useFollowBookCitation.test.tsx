import {
  quranReferenceSource,
  type BookPassageAddress,
  type DocumentAddress,
} from '@muminbook/core';
import { getDocument, getFileDetails } from '@muminbook/web/files/resources';
import { renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { getPassageCitation } from '../../services/suhuf.service';
import { useFollowBookCitation } from '../useFollowBookCitation';

const context = vi.hoisted(() => ({
  openConnections: vi.fn(),
  setConnectionReplacement: vi.fn(),
  selectConnectionPassage: vi.fn(),
  surahs: [
    { uuid: 1, totalAyat: 7 },
    { uuid: 2, totalAyat: 286 },
  ],
  panels: [{ active: true, direction: 'right' }],
}));
const { error } = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ error }),
}));
vi.mock('../../workspace/hooks/useSuhufWorkspaceContext', () => ({
  useSuhufWorkspaceContext: () => context,
}));
vi.mock('@muminbook/web/files/resources', () => ({
  getDocument: vi.fn(),
  getFileDetails: vi.fn(),
}));
vi.mock('../../services/suhuf.service', () => ({
  getPassageCitation: vi.fn(),
}));

const hadith: BookPassageAddress = {
  kind: 'hadith',
  source: 'sahih-bukhari',
  edition: 'hadeethenc:ar:fixture',
  passage: '17',
};
const quote = {
  citation: { address: hadith, label: 'Hadith 17' },
  uuid: 17,
  title: 'Sahih al-Bukhari',
  files: [],
};
const documentAddress: DocumentAddress = {
  kind: 'document',
  fileId: 'note',
  location: {
    blockId: 'opening',
    offset: 5,
    before: 'Study',
    after: ' notes',
  },
};
const note = {
  schemaVersion: 1 as const,
  revision: 2,
  content: {
    type: 'doc',
    content: [
      {
        type: 'paragraph',
        attrs: { id: 'opening' },
        content: [{ type: 'text', text: 'Study notes' }],
      },
    ],
  },
};

beforeEach(() => {
  vi.resetAllMocks();
  context.openConnections.mockReturnValue(true);
  vi.mocked(getPassageCitation).mockResolvedValue(quote);
  vi.mocked(getDocument).mockResolvedValue(note);
  vi.mocked(getFileDetails).mockResolvedValue({
    fileFormat: 'document',
    path: 'my-files/Study notes',
  });
});

it('opens the verified Arabic Hadith edition at its exact passage and requests replacement when full', async () => {
  const { result } = renderHook(useFollowBookCitation);
  context.openConnections.mockReturnValue(false);
  await result.current(hadith);
  const sources = [{ kind: 'book', source: hadith.source, name: quote.title }];
  const position = { id: 'hadith-ar-17', uuid: 17, word: 0, offset: 0 };
  expect(getPassageCitation).toHaveBeenCalledExactlyOnceWith(
    hadith.source,
    17,
    expect.any(AbortSignal),
    'ar'
  );
  expect(context.openConnections).toHaveBeenCalledExactlyOnceWith(
    sources,
    position
  );
  expect(context.setConnectionReplacement).toHaveBeenCalledExactlyOnceWith({
    sources,
    position,
  });
});

it('warns that an edition changed and does not open a different passage or edition', async () => {
  const { result } = renderHook(useFollowBookCitation);
  const repair = vi.fn();
  await result.current(
    { ...hadith, edition: 'hadeethenc:en:older' },
    undefined,
    undefined,
    repair
  );
  expect(repair).toHaveBeenCalledExactlyOnceWith(
    'The cited source edition has changed.'
  );
  expect(context.openConnections).not.toHaveBeenCalled();
});

it('opens a Document at its verified text anchor and rejects an edited anchor', async () => {
  const { result } = renderHook(useFollowBookCitation);
  await result.current(documentAddress);
  expect(context.openConnections).toHaveBeenCalledExactlyOnceWith(
    [{ kind: 'file', source: 'note', name: 'Study notes' }],
    { id: 'block-opening', word: 5, offset: 0 }
  );

  const repair = vi.fn();
  await result.current(
    {
      ...documentAddress,
      location: { ...documentAddress.location!, after: ' replaced' },
    },
    undefined,
    undefined,
    repair
  );
  expect(repair).toHaveBeenCalledExactlyOnceWith(
    'The linked Document location has changed.'
  );
  expect(context.openConnections).toHaveBeenCalledOnce();
});

it.each([403, 404, 503])(
  'distinguishes an inaccessible Document from a temporary HTTP %i failure',
  async (status) => {
    vi.mocked(getDocument).mockRejectedValue({ status });
    const { result } = renderHook(useFollowBookCitation);
    await result.current(documentAddress);
    expect(context.openConnections).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledExactlyOnceWith({
      message:
        status === 503
          ? 'Could not open the linked Document. Try again.'
          : 'The linked Document is unavailable. Open the reference in the Document editor to repair it.',
    });
  }
);

it('uses the active pane for a Quran reference and rejects an out-of-range ayah', async () => {
  const { result } = renderHook(useFollowBookCitation);
  const rect = new DOMRect(10, 20, 50, 20);
  await result.current({ kind: quranReferenceSource, surah: 2, ayah: 3 }, rect);
  expect(context.selectConnectionPassage).toHaveBeenCalledExactlyOnceWith(
    quranReferenceSource,
    { uuid: 10 },
    'right',
    undefined,
    rect
  );
  await result.current(
    { kind: quranReferenceSource, surah: 2, ayah: 287 },
    rect
  );
  expect(error).toHaveBeenCalledExactlyOnceWith({
    message: 'Could not open the Quran reference.',
  });
  expect(context.selectConnectionPassage).toHaveBeenCalledOnce();
});

it('aborts a superseded lookup and ignores its late result', async () => {
  const older = Promise.withResolvers<typeof quote>();
  vi.mocked(getPassageCitation).mockReturnValueOnce(older.promise);
  const { result } = renderHook(useFollowBookCitation);
  const pending = result.current(hadith);
  const signal = vi.mocked(getPassageCitation).mock.calls[0][2];
  await result.current(documentAddress);
  expect(signal?.aborted).toBe(true);
  older.resolve(quote);
  await pending;
  expect(context.openConnections).toHaveBeenCalledOnce();
  expect(error).not.toHaveBeenCalled();
});
