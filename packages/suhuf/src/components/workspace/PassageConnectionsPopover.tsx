import {
  createNameSearch,
  isHadithCollection,
  quranReferenceSource,
  type DocumentCitation,
} from '@muminbook/core';
import { Button, Flex, Popover, Portal, Stack, Text } from '@chakra-ui/react';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { isQuranReadingSource } from '@muminbook/web/reading/api/readingPagesOptions';
import { tafsirBlocks } from '@muminbook/web/reading/components/content/TafsirContent';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { fileAvailabilityQueryMeta } from '@muminbook/web/files/resources';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useSuhufWorkspaceContext } from '../../workspace/hooks/useSuhufWorkspaceContext';
import {
  connectionId,
  eligibleConnectionBooks,
  maxConnectionTabs,
  mergeConnectionTabs,
} from '../../connections/connections';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import type { ConnectionSource, Direction, SuhufPosition } from '../../types';
import {
  ConnectionFileIcon,
  ConnectionPlayIcon,
  LinkedDocumentTextIcon,
} from '../icons/ConnectionIcons';
import { NewFileIcon } from '../icons/PersonalFileActionIcons';
import { ConnectionPicker, ConnectionPickerOption } from './ConnectionPicker';
import { CitationDocumentChooser } from './CitationDocumentChooser';
import { BookCommentPopover } from './BookCommentPopover';
import { selectedBookAnnotationText } from '../../bookAnnotationSelection';
import {
  citationQueryKey,
  getPassageCitation,
  type CitationBacklink,
} from '../../services/suhuf.service';
import {
  nextPendingAnnotationId,
  useCreateBookAnnotation,
} from '../../hooks/useBookAnnotationChanges';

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
    historyCursor?: number;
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
              const opened =
                destination.historyCursor !== undefined
                  ? openConnections(
                      destination.sources,
                      destination.position,
                      closed,
                      destination.matches,
                      destination.historyCursor
                    )
                  : destination.matches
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
                      );
              if (opened) onClose();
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
  bookStatus,
  play,
  addCitation,
  addQuotation,
  backlinks,
  onBacklink,
  backlinkStatus,
  onApply,
  onCancel,
}: {
  books: BookCatalogEntry[];
  bookStatus?: ReactNode;
  play?: () => void;
  addCitation?: () => void;
  addQuotation?: () => void;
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
    (matches) => [matches[0].name]
  );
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
            {files.map((matches) => (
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
                </Flex>
              </Button>
            ))}
          </>
        ) : undefined
      }
      emptyMessage="No connections found."
      error={
        selectedBooks.length > maxConnectionTabs
          ? `Choose no more than ${maxConnectionTabs} sources.`
          : undefined
      }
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
            <Tooltip content="Play ayah">
              <Button
                size="xs"
                variant="ghost"
                aria-label="Play ayah"
                onClick={play}
              >
                <ConnectionPlayIcon aria-hidden="true" />
              </Button>
            </Tooltip>
          )}
          {addCitation && (
            <Tooltip content="Add to Document">
              <Button
                size="xs"
                variant="ghost"
                aria-label="Add to Document"
                onClick={addCitation}
              >
                <NewFileIcon aria-hidden="true" />
              </Button>
            </Tooltip>
          )}
          {addQuotation && (
            <Tooltip content="Insert quotation into Document">
              <Button
                size="xs"
                variant="ghost"
                aria-label="Insert quotation into Document"
                onClick={addQuotation}
              >
                <LinkedDocumentTextIcon aria-hidden="true" />
              </Button>
            </Tooltip>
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
    suhuf,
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
  const language = selection?.language;
  const hadith = isHadithCollection(source);
  const isReference = source === quranReferenceSource;
  const lookup = useQuery({
    queryKey: ['suhuf', suhuf._id, ...citationQueryKey, source, uuid, language],
    queryFn: ({ signal }) =>
      getPassageCitation(source!, uuid!, signal, language, suhuf._id),
    enabled: Boolean(
      connectionPopoverOpen &&
      uuid &&
      source &&
      (isReference ||
        hadith ||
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
      hadith ||
      (isQuranReadingSource(selection.source) &&
        origin?.sourceMetadata?.provider === 'quran-foundation'))
      ? eligibleConnectionBooks(books).filter(
          (book) =>
            book.uuid !== selection.source &&
            (hadith
              ? isHadithCollection(book.uuid)
              : book.sourceMetadata?.provider ===
                (isReference
                  ? 'quran-foundation'
                  : origin?.sourceMetadata?.provider))
        )
      : [];
  const related = useQueries({
    queries: candidates.map((book) => ({
      queryKey: [...citationQueryKey, book.uuid, uuid, language],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getPassageCitation(book.uuid, uuid!, signal, language),
      enabled: connectionPopoverOpen && Boolean(uuid),
      retry: false,
      meta: fileAvailabilityQueryMeta,
    })),
  });
  const results = candidates.filter(
    (_, index) => related[index]?.data?.citation?.address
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
              maxH="min(420px, 70dvh, var(--available-height))"
              display="flex"
              flexDirection="column"
              overflow="hidden"
              showArrow
            >
              <PassageConnectionsContent
                books={results}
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
                  resolved?.citation && selection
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
                  resolved?.citation && quotation && selection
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
                      id: hadith
                        ? `hadith-${language ?? 'en'}-${uuid}`
                        : `ayah-${uuid}`,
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

function DirectAnnotationSelection({
  recentHighlight,
}: {
  recentHighlight: RefObject<{ key: string; at: number } | undefined>;
}) {
  const {
    connectionSelection: selection,
    connectionPopoverOpen,
    setConnectionPopoverOpen,
  } = useSuhufWorkspaceContext();
  const { mutateAsync: create } = useCreateBookAnnotation();
  const { books } = useBooks();
  const title =
    books.find((book) => book.uuid === selection?.source)?.label ??
    selection?.source;
  const passage = selection?.passage;
  const reference =
    passage?.divisions && passage.ayahNumber
      ? `${passage.divisions.surah}:${passage.ayahNumber}`
      : String(passage?.uuid ?? '');
  const label = `${title} · ${reference}`;
  const toast = useXToast();
  useEffect(() => {
    if (!connectionPopoverOpen || !selection?.intent) return;
    const selectedText = selection.selectedText?.trim();
    if (!selection.passage || !selectedText) {
      setConnectionPopoverOpen(false);
      toast.error('Select words in one passage to add an annotation.');
      return;
    }
    if (selection.intent === 'comment') {
      const current = selectedBookAnnotationText(selection.passage.uuid);
      if (
        current?.text === selectedText &&
        current.textOffset === selection.textOffset &&
        current.section === selection.section
      )
        window.getSelection()?.removeAllRanges();
      return;
    }
    setConnectionPopoverOpen(false);
    const key = `${selection.source}:${selection.passage.uuid}:${selection.language}:${selection.section}:${selection.textOffset}:${selectedText}`;
    const now = Date.now();
    if (
      recentHighlight.current?.key === key &&
      now - recentHighlight.current.at < 1000
    )
      return;
    recentHighlight.current = { key, at: now };
    const current = selectedBookAnnotationText(selection.passage.uuid);
    if (
      current?.text === selectedText &&
      current.textOffset === selection.textOffset &&
      current.section === selection.section
    )
      window.getSelection()?.removeAllRanges();
    void create({
      id: nextPendingAnnotationId(),
      label,
      input: {
        source: selection.source,
        passage: selection.passage.uuid,
        language: selection.language,
        selectedText,
        textOffset: selection.textOffset,
        section: selection.section,
        color: 'yellow',
        comment: '',
        requestId: crypto.randomUUID(),
      },
    }).catch(() => {
      if (recentHighlight.current?.at === now)
        recentHighlight.current = undefined;
      toast.error('Could not save this highlight. Try again.');
    });
  }, [
    connectionPopoverOpen,
    create,
    label,
    recentHighlight,
    selection,
    setConnectionPopoverOpen,
    toast,
  ]);

  if (
    !connectionPopoverOpen ||
    selection?.intent !== 'comment' ||
    !selection.passage ||
    !selection.rect ||
    !selection.selectedText?.trim()
  )
    return null;
  return (
    <BookCommentPopover
      source={selection.source}
      passage={selection.passage.uuid}
      language={selection.language}
      selectedText={selection.selectedText.trim()}
      textOffset={selection.textOffset}
      section={selection.section}
      anchorRect={selection.rect}
      label={label}
      onClose={() => {
        window.getSelection()?.removeAllRanges();
        setConnectionPopoverOpen(false);
      }}
    />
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
  const recentHighlight = useRef<{ key: string; at: number }>(undefined);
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
      {connectionSelection?.intent ? (
        <DirectAnnotationSelection
          recentHighlight={recentHighlight}
          key={`${connectionSelection.source}:${connectionSelection.passage?.uuid}:${connectionSelection.textOffset}:${connectionSelection.rect?.x}:${connectionSelection.rect?.y}:${connectionSelection.selectedText}`}
        />
      ) : (
        <SelectionConnections
          onAddCitation={setChosenPassage}
          key={
            connectionSelection
              ? `${connectionSelection.source}:${connectionSelection.passage?.uuid}:${connectionSelection.rect?.x}:${connectionSelection.rect?.y}`
              : 'none'
          }
        />
      )}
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
