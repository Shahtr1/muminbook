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
import { useQuery } from '@tanstack/react-query';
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
  play?: () => void;
  addCitation?: () => void;
  addQuotation?: () => void;
  quotationNotice?: string;
  backlinks?: CitationBacklink[];
  onBacklink?: (file: CitationBacklink) => void;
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
  ]);
  const files = createNameSearch(query).filter(backlinks ?? [], (file) => [
    file.name,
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
      files={
        files.length || backlinkStatus ? (
          <>
            {backlinkStatus}
            {files.map((file) => (
              <Button
                key={file.id}
                size="sm"
                variant="ghost"
                justifyContent="start"
                whiteSpace="normal"
                h="auto"
                minH="9"
                onClick={() => onBacklink?.(file)}
              >
                <ConnectionFileIcon aria-hidden="true" />
                {file.name}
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
  const results =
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
  function open(sources: ConnectionSource[], position: SuhufPosition) {
    window.getSelection()?.removeAllRanges();
    if (!openConnections(sources, position)) {
      setConnectionPopoverOpen(false);
      setConnectionReplacement({ sources, position });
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
                  lookup.isError ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => void lookup.refetch()}
                    >
                      Retry loading Document citations
                    </Button>
                  ) : undefined
                }
                onBacklink={({ id, name, blockId }) =>
                  open([{ kind: 'file', source: id, name }], {
                    id: `block-${blockId}`,
                    offset: 0,
                  })
                }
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
