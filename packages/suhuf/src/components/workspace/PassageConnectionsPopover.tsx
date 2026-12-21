import {
  createNameSearch,
  quranReferenceSource,
  type DocumentCitation,
} from '@muminbook/core';
import { Button, Flex, Popover, Portal, Stack, Text } from '@chakra-ui/react';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { isQuranReadingSource } from '@muminbook/web/reading/api/readingPagesOptions';
import { tafsirBlocks } from '@muminbook/web/reading/components/content/TafsirContent';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useMemo, useState, type ReactNode } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { fileAvailabilityQueryMeta } from '@muminbook/web/files/resources';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import {
  connectionId,
  eligibleConnectionBooks,
  maxConnectionTabs,
  mergeConnectionTabs,
} from '../../connections';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import type { ConnectionSource, Direction, SuhufPosition } from '../../types';
import {
  ConnectionFileIcon,
  ConnectionPlayIcon,
} from '../icons/ConnectionIcons';
import { ConnectionPicker, ConnectionPickerOption } from './ConnectionPicker';
import { CitationDocumentChooser } from './CitationDocumentChooser';
import {
  citationQueryKey,
  getPassageCitation,
  type CitationBacklink,
} from '../../suhuf.service';

export function quotationFromPassage(
  rawText: string | undefined,
  kind: string,
  selectedText?: string
) {
  if (!rawText) return;
  const text =
    kind === 'commentary'
      ? tafsirBlocks(rawText)
          .map((block) => block.text)
          .join('\n\n')
      : rawText;
  if (!text) return;
  if (selectedText)
    return selectedText.length <= 80_000 && text.includes(selectedText)
      ? selectedText
      : undefined;
  return text.length <= 80_000 ? text : undefined;
}

function ReplaceConnectionSources({
  destination,
  onClose,
}: {
  destination: {
    sources: ConnectionSource[];
    position: SuhufPosition;
    matches?: SuhufPosition[];
  };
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
                destination.matches
                  ? openConnections(
                      destination.sources,
                      destination.position,
                      closed,
                      destination.matches
                    )
                  : openConnections(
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
  bookDetails,
  bookStatus,
  play,
  addCitation,
  addQuotation,
  quotationNotice,
  backlinks,
  onBacklink,
  backlinkStatus,
  onApply,
  onCancel,
}: {
  books: BookCatalogEntry[];
  bookDetails?: Record<string, { excerpt?: string; label: string }>;
  bookStatus?: ReactNode;
  play?: () => void;
  addCitation?: () => void;
  addQuotation?: () => void;
  quotationNotice?: string;
  backlinks?: CitationBacklink[];
  onBacklink?: (files: CitationBacklink[]) => void;
  backlinkStatus?: ReactNode;
  onApply: (sources: ConnectionSource[]) => void;
  onCancel: () => void;
}) {
  const { text } = useSemanticColors();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const results = createNameSearch(query).filter(books, (book) => [
    book.label,
    book.author,
    bookDetails?.[book.uuid]?.label,
    bookDetails?.[book.uuid]?.excerpt,
  ]);
  const groupedFiles = new Map<string, CitationBacklink[]>();
  for (const file of backlinks ?? []) {
    const group = groupedFiles.get(file.id) ?? [];
    if (!group.some((match) => match.blockId === file.blockId))
      group.push(file);
    groupedFiles.set(file.id, group);
  }
  const files = createNameSearch(query).filter(
    [...groupedFiles.values()],
    (matches) => [matches[0].name, ...matches.map((match) => match.excerpt)]
  );
  const search = createNameSearch(query);
  const fileResults = files.map((matches) => ({
    matches,
    excerpt:
      matches.find((match) => search.matches(match.excerpt ?? ''))?.excerpt ??
      matches[0].excerpt,
  }));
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
        results.length || bookStatus ? (
          <>
            {bookStatus}
            {results.map((book) => (
              <ConnectionPickerOption
                key={book.uuid}
                name={book.label}
                detail={`${book.sourceMetadata?.resourceGroup === 'tafsirs' ? 'Commentary on this ayah' : 'Same ayah'} (1 match)`}
                excerpt={bookDetails?.[book.uuid]?.excerpt}
                checked={selected.includes(book.uuid)}
                onToggle={() =>
                  setSelected((current) =>
                    current.includes(book.uuid)
                      ? current.filter((id) => id !== book.uuid)
                      : [...current, book.uuid]
                  )
                }
              />
            ))}
          </>
        ) : undefined
      }
      files={
        files.length || backlinkStatus ? (
          <>
            {backlinkStatus}
            {fileResults.map(({ matches, excerpt }) => (
              <Button
                key={matches[0].id}
                size="sm"
                variant="ghost"
                justifyContent="start"
                whiteSpace="normal"
                h="auto"
                minH="9"
                onClick={() => onBacklink?.(matches)}
              >
                <ConnectionFileIcon aria-hidden="true" />
                <Flex
                  direction="column"
                  align="start"
                  minW="0"
                  overflowWrap="anywhere"
                >
                  <Text>{matches[0].name}</Text>
                  <Text fontSize="xs" color={text.secondary}>
                    Your note · {matches.length}{' '}
                    {matches.length === 1 ? 'match' : 'matches'}
                  </Text>
                  {excerpt && (
                    <Text fontSize="xs" color={text.secondary} lineClamp={2}>
                      {excerpt}
                    </Text>
                  )}
                </Flex>
              </Button>
            ))}
          </>
        ) : undefined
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
        <>
          {play && (
            <Button
              size="sm"
              variant="ghost"
              justifyContent="start"
              onClick={play}
            >
              <ConnectionPlayIcon aria-hidden="true" />
              Play ayah
            </Button>
          )}
          {addCitation && (
            <Button
              size="sm"
              variant="ghost"
              justifyContent="start"
              onClick={addCitation}
            >
              <ConnectionFileIcon aria-hidden="true" />
              Add to Document
            </Button>
          )}
          {addQuotation && (
            <Button
              size="sm"
              variant="ghost"
              justifyContent="start"
              onClick={addQuotation}
            >
              <ConnectionFileIcon aria-hidden="true" />
              Insert quotation into Document
            </Button>
          )}
          {quotationNotice && (
            <Text px="2" fontSize="xs" color={text.secondary}>
              {quotationNotice}
            </Text>
          )}
        </>
      }
    />
  );
}

function SelectionConnections({
  onAddCitation,
}: {
  onAddCitation: (selection: {
    citation: DocumentCitation;
    direction: Direction;
    quotation?: string;
  }) => void;
}) {
  const {
    connectionSelection: selection,
    connectionPopoverOpen,
    setConnectionPopoverOpen,
    openConnections,
    setConnectionReplacement,
  } = useSuhufWorkspaceContext();
  const { books } = useBooks();
  const origin = books.find((book) => book.uuid === selection?.source);
  const uuid = selection?.passage?.uuid;
  const source = selection?.source;
  const isReference = source === quranReferenceSource;
  const lookup = useQuery({
    queryKey: [...citationQueryKey, source, uuid],
    queryFn: ({ signal }) => getPassageCitation(source!, uuid!, signal),
    enabled: Boolean(
      connectionPopoverOpen &&
      !selection?.relatedOnly &&
      uuid &&
      source &&
      (isReference ||
        (origin?.sourceMetadata?.provider === 'quran-foundation' &&
          isQuranReadingSource(source)))
    ),
    retry: false,
    meta: fileAvailabilityQueryMeta,
  });
  const resolved = lookup.isError ? undefined : lookup.data;
  const quotation = useMemo(
    () =>
      quotationFromPassage(
        resolved?.quotationText,
        resolved?.citation?.address?.kind ?? '',
        selection?.selectedText
      ),
    [resolved, selection?.selectedText]
  );
  const candidates =
    selection?.passage &&
    (isReference ||
      (isQuranReadingSource(selection.source) &&
        origin?.sourceMetadata?.provider === 'quran-foundation'))
      ? eligibleConnectionBooks(books).filter(
          (book) =>
            book.uuid !== selection.source &&
            book.sourceMetadata?.provider ===
              (isReference
                ? 'quran-foundation'
                : origin?.sourceMetadata?.provider)
        )
      : [];
  const related = useQueries({
    queries: candidates.map((book) => ({
      queryKey: [...citationQueryKey, book.uuid, uuid],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getPassageCitation(book.uuid, uuid!, signal),
      enabled: connectionPopoverOpen && Boolean(uuid),
      retry: false,
      meta: fileAvailabilityQueryMeta,
    })),
  });
  const results = candidates.filter(
    (_, index) => related[index]?.data?.citation?.address
  );
  const bookDetails = Object.fromEntries(
    candidates.flatMap((book, index) => {
      const match = related[index]?.data;
      if (!match?.citation?.address) return [];
      const excerpt = quotationFromPassage(
        match.quotationText,
        match.citation.address.kind
      );
      return [
        [
          book.uuid,
          {
            label: match.citation.label,
            excerpt: excerpt?.replace(/\s+/g, ' ').slice(0, 120),
          },
        ],
      ];
    })
  );
  function open(
    sources: ConnectionSource[],
    position: SuhufPosition,
    matches?: SuhufPosition[]
  ) {
    window.getSelection()?.removeAllRanges();
    const opened = matches
      ? openConnections(sources, position, [], matches)
      : openConnections(sources, position);
    if (!opened) {
      setConnectionPopoverOpen(false);
      setConnectionReplacement({ sources, position, matches });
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
                bookDetails={bookDetails}
                bookStatus={
                  related.some((query) => query.isPending) ? (
                    <Text fontSize="xs">Finding related books…</Text>
                  ) : related.some(
                      (query) =>
                        query.isError &&
                        !(
                          query.error &&
                          'status' in query.error &&
                          query.error.status === 404
                        )
                    ) ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() =>
                        related.forEach((query) => {
                          if (
                            query.isError &&
                            !(
                              query.error &&
                              'status' in query.error &&
                              query.error.status === 404
                            )
                          )
                            void query.refetch();
                        })
                      }
                    >
                      Retry related books
                    </Button>
                  ) : undefined
                }
                play={
                  selection?.play
                    ? () => {
                        selection.play?.();
                        window.getSelection()?.removeAllRanges();
                        setConnectionPopoverOpen(false);
                      }
                    : undefined
                }
                addCitation={
                  !selection?.relatedOnly && resolved?.citation && selection
                    ? () => {
                        onAddCitation({
                          citation: resolved.citation,
                          direction: selection.direction,
                        });
                        setConnectionPopoverOpen(false);
                      }
                    : undefined
                }
                addQuotation={
                  !selection?.relatedOnly &&
                  resolved?.citation &&
                  quotation &&
                  selection
                    ? () => {
                        onAddCitation({
                          citation: resolved.citation,
                          direction: selection.direction,
                          quotation,
                        });
                        setConnectionPopoverOpen(false);
                      }
                    : undefined
                }
                quotationNotice={
                  resolved?.quotationText &&
                  !quotation &&
                  selection?.selectedText
                    ? 'Select words within one passage to quote them.'
                    : undefined
                }
                backlinks={resolved?.files}
                backlinkStatus={
                  lookup.isPending && lookup.fetchStatus === 'fetching' ? (
                    <Text fontSize="xs">Finding saved Documents…</Text>
                  ) : lookup.isError ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => void lookup.refetch()}
                    >
                      Retry loading Document citations
                    </Button>
                  ) : resolved?.matchesTruncated ? (
                    <Text fontSize="xs">Showing the first 200 matches.</Text>
                  ) : undefined
                }
                onBacklink={(files) => {
                  const [first] = files;
                  if (!first) return;
                  const matches = files.map(({ blockId }) => ({
                    id: `block-${blockId}`,
                    offset: 0,
                  }));
                  open(
                    [{ kind: 'file', source: first.id, name: first.name }],
                    matches[0],
                    matches
                  );
                }}
                onApply={(sources) => {
                  if (uuid)
                    open(sources, {
                      id: `ayah-${uuid}`,
                      uuid,
                      word: 0,
                      offset: 0,
                    });
                }}
                onCancel={() => setConnectionPopoverOpen(false)}
              />
            </XPopoverContent>
          </Popover.Positioner>
        </Portal>
      </Popover.Root>
    </>
  );
}

export function PassageConnectionsPopover() {
  const {
    connectionSelection,
    connectionReplacement,
    setConnectionReplacement,
    panels,
    openCitationDocument,
  } = useSuhufWorkspaceContext();
  const [chosenPassage, setChosenPassage] = useState<{
    citation: DocumentCitation;
    direction: Direction;
    quotation?: string;
  }>();
  const openDocuments = panels.flatMap(({ tabs }) =>
    (tabs ?? []).flatMap((tab) =>
      tab.fileType === 'user' && tab.source && tab.name
        ? [
            {
              _id: tab.source,
              name: tab.name,
              type: 'file' as const,
              fileFormat: 'document' as const,
            },
          ]
        : []
    )
  );
  return (
    <>
      <SelectionConnections
        onAddCitation={setChosenPassage}
        key={
          connectionSelection
            ? `${connectionSelection.source}:${connectionSelection.passage?.uuid}:${connectionSelection.rect?.x}:${connectionSelection.rect?.y}`
            : 'none'
        }
      />
      {chosenPassage && (
        <CitationDocumentChooser
          label={chosenPassage.citation.label}
          title={
            chosenPassage.quotation
              ? 'Insert quotation into Document'
              : 'Add to Document'
          }
          openDocuments={openDocuments}
          onChoose={(file, signal) =>
            openCitationDocument(
              file,
              chosenPassage.citation,
              chosenPassage.direction,
              signal,
              chosenPassage.quotation
            )
          }
          onClose={() => setChosenPassage(undefined)}
        />
      )}
      {connectionReplacement && (
        <ReplaceConnectionSources
          destination={connectionReplacement}
          onClose={() => setConnectionReplacement(undefined)}
        />
      )}
    </>
  );
}
