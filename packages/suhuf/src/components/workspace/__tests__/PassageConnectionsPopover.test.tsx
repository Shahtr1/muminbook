import { DesignProvider } from '@muminbook/web/ui/theme/Provider';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ConnectionSource, SuhufPosition } from '../../../types';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  PassageConnectionsPopover,
  quotationFromPassage,
} from '../PassageConnectionsPopover';
import { getPassageCitation } from '../../../suhuf.service';

const mocks = vi.hoisted(() => ({
  useContext: vi.fn(),
  useBooks: vi.fn(),
  openConnections: vi.fn(),
  play: vi.fn(),
  openCitationDocument: vi.fn(),
}));
vi.mock('../../../suhuf.service', () => ({
  citationQueryKey: ['suhuf-citations'],
  getPassageCitation: vi.fn(),
}));
vi.mock('../../../SuhufWorkspaceContext', () => ({
  useSuhufWorkspaceContext: mocks.useContext,
}));
vi.mock('@muminbook/web/reading/hooks/useBooks', () => ({
  useBooks: mocks.useBooks,
}));

function book(uuid: string, label: string, order: number) {
  return {
    uuid,
    label,
    order,
    sourceMetadata: { provider: 'quran-foundation' },
    readingStatus: 'ready',
  } as BookCatalogEntry;
}

const tabs: ConnectionSource[] = [
  { kind: 'book', source: 'sahih', name: 'Saheeh International' },
  ...Array.from({ length: 4 }, (_, index) => ({
    kind: 'file' as const,
    source: `file-${index + 1}`,
    name: `Study notes ${index + 1}`,
  })),
];
type Destination = { sources: ConnectionSource[]; position: SuhufPosition };

function setup(selectedText?: string, relatedOnly = false) {
  const client = new QueryClient();
  const state = {
    connectionSelection: {
      source: 'indopak',
      direction: 'left',
      relatedOnly,
      passage: { uuid: 30 },
      rect: new DOMRect(20, 20, 30, 20),
      play: mocks.play,
      selectedText,
    },
    connectionPopoverOpen: true,
    setConnectionPopoverOpen: (open: boolean) => {
      state.connectionPopoverOpen = open;
      view.rerender(content());
    },
    openConnections: mocks.openConnections,
    layout: { connectionTabs: tabs, isSplit: true },
    panels: [
      {
        direction: 'right',
        tabs: [
          { id: 'note', source: 'note', fileType: 'user', name: 'Field notes' },
        ],
      },
    ],
    connectionReplacement: undefined as Destination | undefined,
    setConnectionReplacement: (destination?: Destination) => {
      state.connectionReplacement = destination;
      view.rerender(content());
    },
    openCitationDocument: mocks.openCitationDocument,
  };
  mocks.useContext.mockReturnValue(state);
  const content = () => (
    <QueryClientProvider client={client}>
      <DesignProvider>
        <PassageConnectionsPopover />
      </DesignProvider>
    </QueryClientProvider>
  );
  const view = render(content());
  return view;
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.useBooks.mockReturnValue({
    books: [
      book('indopak', 'Arabic Quran', 1),
      book('sahih', 'Saheeh International', 2),
      book('ibn-kathir', 'Ibn Kathir', 3),
      book('unsupported-source', 'Other edition', 4),
    ],
  });
  vi.mocked(getPassageCitation).mockResolvedValue({
    citation: {
      address: {
        source: 'indopak',
        edition: 'edition-a',
        kind: 'ayah',
        passage: '30',
      },
      label: 'Arabic Quran · 2:23',
    },
    uuid: 30,
    title: 'Arabic Quran',
    quotationText: 'The full passage and its exact words.',
    files: [{ id: 'note', blockId: 'block-1', name: 'Field notes' }],
  });
});
afterEach(cleanup);

it('quotes the reader wording and excludes commentary markup', () => {
  expect(
    quotationFromPassage(
      '<p>First sentence.</p><p>Second sentence.</p>',
      'commentary',
      'Second sentence.'
    )
  ).toBe('Second sentence.');
  expect(
    quotationFromPassage(
      '<p>First sentence.</p><p>Second sentence.</p>',
      'commentary',
      'Unrelated words'
    )
  ).toBeUndefined();
  expect(
    quotationFromPassage(
      '<p>First sentence.</p><p>Second sentence.</p>',
      'commentary'
    )
  ).toBe('First sentence.\n\nSecond sentence.');
  expect(quotationFromPassage('<p></p>', 'commentary')).toBeUndefined();
  expect(quotationFromPassage('A'.repeat(80_001), 'ayah')).toBeUndefined();
  expect(quotationFromPassage('A'.repeat(80_001), 'ayah', 'AAAA')).toBe('AAAA');
});

it('shows related book sources without offering another citation', async () => {
  setup(undefined, true);
  const chooser = within(
    await screen.findByRole('dialog', { name: 'Passage connections' })
  );
  expect(chooser.getByText('Saheeh International')).toBeVisible();
  expect(chooser.getByText('Ibn Kathir')).toBeVisible();
  expect(chooser.queryByRole('button', { name: 'Add to Document' })).toBeNull();
  expect(
    chooser.queryByRole('button', { name: 'Insert quotation into Document' })
  ).toBeNull();
  expect(getPassageCitation).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(
      chooser.getByRole('checkbox', { name: /Saheeh International/ })
    );
  });
  fireEvent.click(chooser.getByRole('button', { name: 'Open connections' }));
  expect(mocks.openConnections).toHaveBeenCalledWith(
    [{ kind: 'book', source: 'sahih', name: 'Saheeh International' }],
    { id: 'ayah-30', uuid: 30, word: 0, offset: 0 }
  );
});

it('chooses an open Document for the verified citation', async () => {
  setup();
  fireEvent.click(
    await screen.findByRole('button', { name: 'Add to Document' })
  );
  const chooser = within(
    await screen.findByRole('dialog', { name: 'Add to Document' })
  );
  await act(async () => {
    fireEvent.click(chooser.getByRole('button', { name: 'Field notes' }));
  });
  expect(mocks.openCitationDocument).toHaveBeenCalledWith(
    { _id: 'note', name: 'Field notes', type: 'file', fileFormat: 'document' },
    expect.objectContaining({ label: 'Arabic Quran · 2:23' }),
    'left',
    expect.any(AbortSignal),
    undefined
  );
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { name: 'Add to Document' })
    ).not.toBeInTheDocument()
  );
});

it('inserts only verified selected wording and rejects a mismatched selection', async () => {
  setup('exact words');
  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Insert quotation into Document',
    })
  );
  const chooser = within(
    await screen.findByRole('dialog', {
      name: 'Insert quotation into Document',
    })
  );
  await act(async () => {
    fireEvent.click(chooser.getByRole('button', { name: 'Field notes' }));
  });
  expect(mocks.openCitationDocument).toHaveBeenCalledWith(
    expect.objectContaining({ _id: 'note' }),
    expect.objectContaining({ label: 'Arabic Quran · 2:23' }),
    'left',
    expect.any(AbortSignal),
    'exact words'
  );
  cleanup();
  setup('Words from another source');
  await waitFor(() =>
    expect(
      screen.queryByRole('button', {
        name: 'Insert quotation into Document',
      })
    ).not.toBeInTheDocument()
  );
  expect(
    await screen.findByText('Select words within one passage to quote them.')
  ).toBeVisible();
  cleanup();
  setup();
  fireEvent.click(
    await screen.findByRole('button', {
      name: 'Insert quotation into Document',
    })
  );
  const secondChooser = within(
    await screen.findByRole('dialog', {
      name: 'Insert quotation into Document',
    })
  );
  await act(async () => {
    fireEvent.click(secondChooser.getByRole('button', { name: 'Field notes' }));
  });
  expect(mocks.openCitationDocument).toHaveBeenLastCalledWith(
    expect.objectContaining({ _id: 'note' }),
    expect.any(Object),
    'left',
    expect.any(AbortSignal),
    'The full passage and its exact words.'
  );
});

it('keeps requested tabs and retries replacement when workspace capacity changes', async () => {
  mocks.openConnections
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(true);
  setup();
  const popup = within(
    await screen.findByRole('dialog', { name: 'Passage connections' })
  );
  expect(popup.queryByText('Arabic Quran')).not.toBeInTheDocument();
  expect(popup.queryByText('Other edition')).not.toBeInTheDocument();
  const apply = popup.getByRole('button', { name: 'Open connections' });
  expect(apply).toBeDisabled();
  fireEvent.click(
    popup.getByRole('checkbox', { name: /Saheeh International/ })
  );
  fireEvent.click(popup.getByRole('checkbox', { name: /Ibn Kathir/ }));
  await waitFor(() => expect(apply).toBeEnabled());
  fireEvent.click(apply);
  const replace = within(
    await screen.findByRole('dialog', { name: 'Choose sources to close' })
  );
  const confirm = replace.getByRole('button', { name: 'Replace and open' });
  expect(
    replace.getByRole('checkbox', { name: 'Saheeh International' })
  ).toBeDisabled();
  expect(confirm).toBeDisabled();
  fireEvent.click(replace.getByRole('checkbox', { name: 'Study notes 2' }));
  await waitFor(() => expect(confirm).toBeEnabled());
  fireEvent.click(confirm);
  expect(confirm).toBeVisible();
  fireEvent.click(confirm);
  expect(mocks.openConnections).toHaveBeenLastCalledWith(
    [tabs[0], { kind: 'book', source: 'ibn-kathir', name: 'Ibn Kathir' }],
    { id: 'ayah-30', uuid: 30, word: 0, offset: 0 },
    ['file:file-2']
  );
});

it('starts playback through Play ayah without opening any draft Connections tabs', async () => {
  setup();
  const popup = within(
    await screen.findByRole('dialog', { name: 'Passage connections' })
  );
  fireEvent.click(popup.getByRole('checkbox', { name: /Ibn Kathir/ }));
  fireEvent.click(popup.getByRole('button', { name: 'Play ayah' }));
  expect(mocks.play).toHaveBeenCalledOnce();
  expect(mocks.openConnections).not.toHaveBeenCalled();
});
