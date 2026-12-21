import { Button, Flex, Input, Text } from '@chakra-ui/react';
import {
  documentLocationMatches,
  type DocumentAddress,
  type DocumentCitation,
} from '@muminbook/core';
import {
  getDocument,
  searchPersonalResources,
  type ResourceSummary,
} from '@muminbook/web/files/resources';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { DocumentReadOnlyContent } from './DocumentReadOnlyContent';
import { LinkDestinationControls } from './LinkDestinationControls';
import { linkDestinationSurfaces } from './linkDestinationAppearance';

export function DocumentLinkDestination({
  selectedText,
  openDocuments,
  onAdd,
  onCancel,
  allowNewSource = true,
  limitMessage,
  searchFiles = searchPersonalResources,
  loadDocument = getDocument,
}: {
  selectedText: string;
  openDocuments: ResourceSummary[];
  onAdd: (citation: DocumentCitation) => void;
  onCancel: () => void;
  allowNewSource?: boolean;
  limitMessage?: string;
  searchFiles?: typeof searchPersonalResources;
  loadDocument?: typeof getDocument;
}) {
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const [file, setFile] = useState<ResourceSummary | undefined>(
    openDocuments[0]
  );
  const [specific, setSpecific] = useState(false);
  const [line, setLine] = useState('1');
  const [column, setColumn] = useState('1');
  const [location, setLocation] = useState<DocumentAddress['location']>();
  const viewport = useRef<HTMLDivElement>(null);
  const previewId = useId();
  const inputAppearance = useWindowInputAppearance();
  const { surface, text } = useSemanticColors();
  const { field } = linkDestinationSurfaces(surface, file?._id);
  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);
  const search = useQuery({
    queryKey: ['resources', 'document-link-search', previewId, term],
    queryFn: ({ signal }) => searchFiles(term, signal),
    enabled: Boolean(term) && term === query.trim(),
    retry: false,
  });
  const candidates = [
    ...(query.trim()
      ? (query.trim() === term ? (search.data?.matches ?? []) : []).filter(
          (item) => item.type === 'file' && item.fileFormat === 'document'
        )
      : openDocuments),
    ...(file ? [file] : []),
  ].filter(
    (item, index, items) =>
      items.findIndex((other) => other._id === item._id) === index &&
      (allowNewSource || openDocuments.some((open) => open._id === item._id))
  );
  const document = useQuery({
    queryKey: ['suhuf-document-link-preview', file?._id],
    queryFn: ({ signal }) => loadDocument(file!._id, signal),
    enabled: Boolean(file),
    retry: false,
    gcTime: 0,
  });
  const selectLocation = useCallback(
    (selectedLine: number, selectedColumn: number) => {
      setSpecific(true);
      if (line === String(selectedLine) && column === String(selectedColumn))
        return;
      setLocation(undefined);
      setLine(String(selectedLine));
      setColumn(String(selectedColumn));
    },
    [line, column]
  );
  const updateCoordinates = useCallback(
    (nextLine: number, nextColumn: number) => {
      setLine(String(nextLine));
      setColumn(String(nextColumn));
    },
    []
  );
  const validLocation = Boolean(
    location &&
    document.data &&
    documentLocationMatches(document.data.content, location)
  );
  return (
    <Flex direction="column" flex="1" minH="0" minW="0">
      <LinkDestinationControls
        sources={candidates.map((item) => ({
          uuid: item._id,
          label: item.name,
        }))}
        sourceKind="document"
        source={file?._id}
        selectedText={selectedText}
        limitMessage={limitMessage}
        search={{
          value: query,
          onChange: setQuery,
          status: !query.trim()
            ? 'Search My Files for another Document.'
            : query.trim() !== term || search.isPending
              ? 'Searching My Files…'
              : search.isError
                ? 'Couldn’t search My Files. Try the search again.'
                : !search.data.matches.some(
                      (item) =>
                        item.type === 'file' && item.fileFormat === 'document'
                    )
                  ? 'No matching Documents.'
                  : undefined,
        }}
        status={
          !file
            ? 'Choose a Document from the dropdown.'
            : document.isError
              ? 'Couldn’t open the Document.'
              : document.isPending
                ? 'Opening Document…'
                : specific
                  ? validLocation
                    ? `Line ${line}, column ${column}`
                    : 'Choose a valid line and column, or highlight text in the Document.'
                  : 'Links to the beginning of this Document. Highlight text to choose a specific location.'
        }
        canAdd={Boolean(
          file && document.isSuccess && (!specific || validLocation)
        )}
        onSourceChange={(id) => {
          const next = candidates.find((item) => item._id === id);
          if (!next || next._id === file?._id) return;
          setFile(next);
          setLocation(undefined);
          setLine('1');
          setColumn('1');
        }}
        onRetry={
          document.isError
            ? () => void document.refetch()
            : search.isError
              ? () => void search.refetch()
              : undefined
        }
        onAdd={() => {
          if (file && document.isSuccess && (!specific || validLocation))
            onAdd({
              address: {
                kind: 'document',
                fileId: file._id,
                ...(specific && location ? { location } : {}),
              },
              label: file.name,
            });
        }}
        onCancel={onCancel}
      >
        {file && (
          <>
            <Flex gap="1" wrap="wrap" align="center">
              <Button
                size="xs"
                variant={specific ? 'ghost' : 'solid'}
                aria-pressed={!specific}
                onClick={() => {
                  const selection =
                    viewport.current?.ownerDocument.getSelection();
                  if (
                    selection?.anchorNode &&
                    viewport.current?.contains(selection.anchorNode)
                  )
                    selection.removeAllRanges();
                  setSpecific(false);
                }}
              >
                Whole Document
              </Button>
              <Button
                size="xs"
                variant={specific ? 'solid' : 'ghost'}
                aria-pressed={specific}
                onClick={() => setSpecific(true)}
              >
                Specific location
              </Button>
              {specific && (
                <>
                  <Flex as="label" align="center" gap="1">
                    <Text fontSize="xs">Line</Text>
                    <Input
                      {...inputAppearance}
                      size="xs"
                      w="14"
                      aria-label="Destination line"
                      type="number"
                      min={1}
                      value={line}
                      onChange={(event) => {
                        setLocation(undefined);
                        setLine(event.target.value);
                      }}
                    />
                  </Flex>
                  <Flex as="label" align="center" gap="1">
                    <Text fontSize="xs">Column</Text>
                    <Input
                      {...inputAppearance}
                      size="xs"
                      w="14"
                      aria-label="Destination column"
                      type="number"
                      min={1}
                      value={column}
                      onChange={(event) => {
                        setLocation(undefined);
                        setColumn(event.target.value);
                      }}
                    />
                  </Flex>
                </>
              )}
            </Flex>
            {specific && (
              <Text fontSize="xs" color={text.secondary}>
                Enter a line and column, or highlight text in the Document
                below.
              </Text>
            )}
          </>
        )}
      </LinkDestinationControls>
      <Flex direction="column" flex="1" minH="0" minW="0" bg={field}>
        {!file ? (
          <Flex flex="1" align="center" justify="center" p="4">
            <Text fontSize="sm">
              Choose a Document to read and select its destination.
            </Text>
          </Flex>
        ) : document.isPending ? (
          <Loader />
        ) : document.isError ? (
          <SomethingWentWrong
            transparent
            onRetry={() => void document.refetch()}
          />
        ) : (
          <DocumentReadOnlyContent
            key={file._id}
            content={document.data.content}
            reader={{ viewport, background: field }}
            onLocationSelect={selectLocation}
            locationRequest={
              specific
                ? {
                    line: Number(line),
                    column: Number(column),
                    location,
                    onCoordinatesChange: updateCoordinates,
                    onResolve: setLocation,
                  }
                : undefined
            }
          />
        )}
      </Flex>
    </Flex>
  );
}
