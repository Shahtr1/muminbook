import { Button, Flex, Input, Stack, Text } from '@chakra-ui/react';
import type { DocumentAddress, DocumentCitation } from '@muminbook/core';
import {
  getDocument,
  type ResourceSummary,
  type ResourceSearchMatch,
  type searchPersonalResources,
} from '@muminbook/web/files/resources';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { DocumentPickerResults } from '../sidebar/DocumentPickerResults';
import { DocumentReadOnlyContent } from './DocumentReadOnlyContent';

export function DocumentLinkChooser({
  onChoose,
  onClose,
  searchFiles,
  loadDocument = getDocument,
}: {
  onChoose: (citation: DocumentCitation) => void;
  onClose: () => void;
  searchFiles?: typeof searchPersonalResources;
  loadDocument?: typeof getDocument;
}) {
  const [query, setQuery] = useState('');
  const [folder, setFolder] =
    useState<Pick<ResourceSearchMatch, 'name' | 'path'>>();
  const [file, setFile] = useState<ResourceSummary>();
  const [specific, setSpecific] = useState(false);
  const [line, setLine] = useState('1');
  const [column, setColumn] = useState('1');
  const [location, setLocation] = useState<DocumentAddress['location']>();
  const viewport = useRef<HTMLDivElement>(null);
  const inputAppearance = useWindowInputAppearance();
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
  const document = useQuery({
    queryKey: ['suhuf-document-link-preview', file?._id],
    queryFn: ({ signal }) => loadDocument(file!._id, signal),
    enabled: Boolean(file),
    retry: false,
    gcTime: 0,
  });
  return (
    <XModal
      isOpen
      title="Link to Document"
      onClose={onClose}
      contentStyles={{
        width: 'min(32rem, calc(100vw - 32px))',
        maxWidth: 'calc(100vw - 32px)',
      }}
    >
      <Stack gap="3" minW="0" maxH="70dvh" overflowY="auto">
        {!file ? (
          <>
            <XSearch
              inputAriaLabel="Search My Files"
              placeholder="Search My Files"
              value={query}
              onChange={setQuery}
            />
            <DocumentPickerResults
              query={query}
              folder={folder}
              search={searchFiles}
              onFolderChange={(next) => {
                setFolder(next);
                setQuery('');
              }}
              onChoose={(next) => {
                setLocation(undefined);
                setFile(next);
              }}
            />
          </>
        ) : (
          <>
            <Flex align="center" justify="space-between" gap="2">
              <Text fontWeight="semibold">{file.name}</Text>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setFile(undefined);
                  setLocation(undefined);
                }}
              >
                Change Document
              </Button>
            </Flex>
            <Flex gap="2" wrap="wrap">
              <Button
                size="sm"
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
                size="sm"
                variant={specific ? 'solid' : 'ghost'}
                aria-pressed={specific}
                onClick={() => setSpecific(true)}
              >
                Specific location
              </Button>
            </Flex>
            {specific && (
              <Flex gap="2">
                <Stack as="label" gap="1" fontSize="sm">
                  Line
                  <Input
                    {...inputAppearance}
                    aria-label="Destination line"
                    type="number"
                    min={1}
                    value={line}
                    onChange={(event) => {
                      setLocation(undefined);
                      setLine(event.target.value);
                    }}
                  />
                </Stack>
                <Stack as="label" gap="1" fontSize="sm">
                  Column
                  <Input
                    {...inputAppearance}
                    aria-label="Destination column"
                    type="number"
                    min={1}
                    value={column}
                    onChange={(event) => {
                      setLocation(undefined);
                      setColumn(event.target.value);
                    }}
                  />
                </Stack>
              </Flex>
            )}
            <Text fontSize="xs">
              {specific
                ? 'Enter a line and column, or highlight text in the preview.'
                : 'Highlight text in the preview to choose a specific location.'}
            </Text>
            <Flex
              h="220px"
              minH="160px"
              minW="0"
              direction="column"
              borderWidth="1px"
            >
              {document.isPending ? (
                <Loader />
              ) : document.isError ? (
                <SomethingWentWrong
                  transparent
                  onRetry={() => void document.refetch()}
                />
              ) : (
                <DocumentReadOnlyContent
                  content={document.data.content}
                  reader={{ viewport }}
                  onLocationSelect={selectLocation}
                  locationRequest={
                    specific
                      ? {
                          line: Number(line),
                          column: Number(column),
                          onResolve: setLocation,
                        }
                      : undefined
                  }
                />
              )}
            </Flex>
            {specific && document.isSuccess && !location && (
              <Text role="status" fontSize="sm">
                Choose a line and column within the preview.
              </Text>
            )}
            <Text fontSize="xs">
              The link keeps this Document’s identity if it is renamed or moved.
            </Text>
          </>
        )}
        <Flex gap="2">
          <Button
            size="sm"
            disabled={!file || !document.isSuccess || (specific && !location)}
            onClick={() => {
              if (file && (!specific || location))
                onChoose({
                  address: {
                    kind: 'document',
                    fileId: file._id,
                    ...(specific && location ? { location } : {}),
                  },
                  label: file.name,
                });
            }}
          >
            Add link
          </Button>
          <Button size="sm" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </Flex>
      </Stack>
    </XModal>
  );
}
