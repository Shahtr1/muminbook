import { createNameSearch } from '@muminbook/core';
import { Button, Flex, Popover, Portal, Stack, Text } from '@chakra-ui/react';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { isQuranReadingSource } from '@muminbook/web/reading/api/readingPagesOptions';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { useState } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import {
  connectionId,
  eligibleConnectionBooks,
  maxConnectionTabs,
  mergeConnectionTabs,
} from '../../connections';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import type { ConnectionSource, SuhufPosition } from '../../types';
import { ConnectionPlayIcon } from '../icons/ConnectionIcons';
import { ConnectionPicker, ConnectionPickerOption } from './ConnectionPicker';

function ReplaceConnectionSources({
  destination,
  onClose,
}: {
  destination: { sources: ConnectionSource[]; position: SuhufPosition };
  onClose: () => void;
}) {
  const { layout, openConnections } = useSuhufWorkspaceContext();
  const [closed, setClosed] = useState<string[]>([]);
  const tabs = layout.connectionTabs ?? [];
  const requested = new Set(destination.sources.map(connectionId));
  const canOpen =
    mergeConnectionTabs(tabs, destination.sources, closed).length <=
    maxConnectionTabs;
  return (
    <XModal
      isOpen
      title="Choose sources to close"
      onClose={onClose}
      footer={
        <Flex gap="2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!canOpen}
            onClick={() => {
              if (
                openConnections(
                  destination.sources,
                  destination.position,
                  closed
                )
              )
                onClose();
            }}
          >
            Replace and open
          </Button>
        </Flex>
      }
    >
      <Stack gap="3">
        <Text>
          Uncheck sources to make room for{' '}
          {destination.sources.map((source) => source.name).join(', ')}.
        </Text>
        {tabs.map((tab) => {
          const id = connectionId(tab);
          return (
            <ConnectionPickerOption
              key={id}
              name={tab.name}
              checked={!closed.includes(id)}
              disabled={requested.has(id)}
              onToggle={() =>
                setClosed((current) =>
                  current.includes(id)
                    ? current.filter((item) => item !== id)
                    : [...current, id]
                )
              }
            />
          );
        })}
        <Text role="status">{closed.length} sources to close</Text>
      </Stack>
    </XModal>
  );
}

export function PassageConnectionsContent({
  books,
  play,
  onApply,
  onCancel,
}: {
  books: BookCatalogEntry[];
  play?: () => void;
  onApply: (sources: ConnectionSource[]) => void;
  onCancel: () => void;
}) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const results = createNameSearch(query).filter(books, (book) => [
    book.label,
    book.author,
  ]);
  const selectedBooks = selected.flatMap((id) => {
    const book = books.find((item) => item.uuid === id);
    return book ? [book] : [];
  });
  return (
    <ConnectionPicker
      searchLabel="Search connections"
      query={query}
      onSearch={setQuery}
      books={
        results.length
          ? results.map((book) => (
              <ConnectionPickerOption
                key={book.uuid}
                name={book.label}
                detail={
                  book.sourceMetadata?.resourceGroup === 'tafsirs'
                    ? 'Commentary on this ayah (1 match)'
                    : 'Same ayah (1 match)'
                }
                checked={selected.includes(book.uuid)}
                onToggle={() =>
                  setSelected((current) =>
                    current.includes(book.uuid)
                      ? current.filter((id) => id !== book.uuid)
                      : [...current, book.uuid]
                  )
                }
              />
            ))
          : undefined
      }
      emptyMessage="No connections found."
      status={`${selectedBooks.length} of ${maxConnectionTabs} sources selected`}
      actionLabel="Open connections"
      actionDisabled={
        !selectedBooks.length || selectedBooks.length > maxConnectionTabs
      }
      onApply={() =>
        onApply(
          selectedBooks.map((book) => ({
            kind: 'book',
            source: book.uuid,
            name: book.label,
          }))
        )
      }
      onCancel={onCancel}
      leadingAction={
        play && (
          <Button
            size="sm"
            variant="ghost"
            justifyContent="start"
            onClick={play}
          >
            <ConnectionPlayIcon aria-hidden="true" />
            Play ayah
          </Button>
        )
      }
    />
  );
}

function SelectionConnections() {
  const {
    connectionSelection: selection,
    connectionPopoverOpen,
    setConnectionPopoverOpen,
    openConnections,
  } = useSuhufWorkspaceContext();
  const { books } = useBooks();
  const [replacement, setReplacement] = useState<{
    sources: ConnectionSource[];
    position: SuhufPosition;
  }>();
  const origin = books.find((book) => book.uuid === selection?.source);
  const results =
    selection?.passage &&
    isQuranReadingSource(selection.source) &&
    origin?.sourceMetadata?.provider === 'quran-foundation'
      ? eligibleConnectionBooks(books).filter(
          (book) =>
            book.uuid !== selection.source &&
            book.sourceMetadata?.provider === origin.sourceMetadata?.provider
        )
      : [];
  function choose(sources: ConnectionSource[]) {
    if (!selection?.passage) return;
    window.getSelection()?.removeAllRanges();
    const position = {
      id: `ayah-${selection.passage.uuid}`,
      uuid: selection.passage.uuid,
      word: 0,
      offset: 0,
    };
    if (!openConnections(sources, position)) {
      setConnectionPopoverOpen(false);
      setReplacement({ sources, position });
    }
  }
  return (
    <>
      <Popover.Root
        open={connectionPopoverOpen && Boolean(selection?.rect)}
        onOpenChange={({ open }) => setConnectionPopoverOpen(open)}
        autoFocus={false}
        lazyMount
        unmountOnExit
        positioning={{
          placement: 'bottom-start',
          getAnchorRect: () => selection?.rect ?? null,
          gutter: 6,
        }}
      >
        <Portal>
          <Popover.Positioner>
            <XPopoverContent
              aria-label="Passage connections"
              w="min(340px, calc(100vw - 24px))"
              maxH="min(70dvh, var(--available-height))"
              showArrow
            >
              <PassageConnectionsContent
                books={results}
                play={
                  selection?.play
                    ? () => {
                        selection.play?.();
                        window.getSelection()?.removeAllRanges();
                        setConnectionPopoverOpen(false);
                      }
                    : undefined
                }
                onApply={choose}
                onCancel={() => setConnectionPopoverOpen(false)}
              />
            </XPopoverContent>
          </Popover.Positioner>
        </Portal>
      </Popover.Root>
      {replacement && (
        <ReplaceConnectionSources
          destination={replacement}
          onClose={() => setReplacement(undefined)}
        />
      )}
    </>
  );
}

export function PassageConnectionsPopover() {
  const { connectionSelection } = useSuhufWorkspaceContext();
  return (
    <SelectionConnections
      key={
        connectionSelection
          ? `${connectionSelection.source}:${connectionSelection.passage?.uuid}:${connectionSelection.rect?.x}:${connectionSelection.rect?.y}`
          : 'none'
      }
    />
  );
}
