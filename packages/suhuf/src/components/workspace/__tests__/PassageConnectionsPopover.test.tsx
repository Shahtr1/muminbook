import { DesignProvider } from '@muminbook/web/ui/theme/Provider';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ConnectionSource } from '../../../types';
import { PassageConnectionsPopover } from '../PassageConnectionsPopover';

const mocks = vi.hoisted(() => ({
  useContext: vi.fn(),
  useBooks: vi.fn(),
  openConnections: vi.fn(),
  play: vi.fn(),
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

function setup() {
  const state = {
    connectionSelection: {
      source: 'indopak',
      passage: { uuid: 30 },
      rect: new DOMRect(20, 20, 30, 20),
      play: mocks.play,
    },
    connectionPopoverOpen: true,
    setConnectionPopoverOpen: (open: boolean) => {
      state.connectionPopoverOpen = open;
      view.rerender(content());
    },
    openConnections: mocks.openConnections,
    layout: { connectionTabs: tabs },
  };
  mocks.useContext.mockReturnValue(state);
  const content = () => (
    <DesignProvider>
      <PassageConnectionsPopover />
    </DesignProvider>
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
});
afterEach(cleanup);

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
