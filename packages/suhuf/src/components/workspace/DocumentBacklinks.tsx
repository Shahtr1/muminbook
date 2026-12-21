import { Button, Flex, Popover, Portal, Stack, Text } from '@chakra-ui/react';
import { getDocumentBacklinks } from '@muminbook/web/files/resources';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { ConnectionFileIcon } from '../icons/ConnectionIcons';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import type { ConnectionSource, SuhufPosition } from '../../types';

export function DocumentBacklinks({ fileId }: { fileId: string }) {
  const { openConnections, setConnectionReplacement } =
    useSuhufWorkspaceContext();
  return (
    <DocumentBacklinksMenu
      fileId={fileId}
      onOpen={(sources, position) => {
        if (!openConnections(sources, position))
          setConnectionReplacement({ sources, position });
      }}
    />
  );
}

export function DocumentBacklinksMenu({
  fileId,
  onOpen,
  loadBacklinks = getDocumentBacklinks,
}: {
  fileId: string;
  onOpen: (sources: ConnectionSource[], position: SuhufPosition) => void;
  loadBacklinks?: typeof getDocumentBacklinks;
}) {
  const [open, setOpen] = useState(false);
  const backlinks = useQuery({
    queryKey: ['suhuf-document-backlinks', fileId],
    queryFn: ({ signal }) => loadBacklinks(fileId, signal),
    enabled: open,
    staleTime: 0,
    retry: false,
  });
  return (
    <Popover.Root
      open={open}
      onOpenChange={({ open }) => setOpen(open)}
      positioning={{ placement: 'top-start' }}
    >
      <Popover.Trigger asChild>
        <Button size="xs" variant="ghost" alignSelf="start">
          Linked Documents
        </Button>
      </Popover.Trigger>
      <Portal>
        <XPopoverContent
          aria-label="Linked Documents"
          maxH="min(60dvh, 320px)"
          overflowY="auto"
          w="280px"
          p="3"
        >
          <Stack gap="2">
            <Text fontWeight="semibold" fontSize="sm">
              Linked Documents
            </Text>
            {backlinks.isPending || backlinks.isError ? (
              <Flex w="full" minH="160px" align="center" justify="center">
                {backlinks.isPending ? (
                  <Loader />
                ) : (
                  <SomethingWentWrong
                    transparent
                    onRetry={() => void backlinks.refetch()}
                  />
                )}
              </Flex>
            ) : backlinks.data.length ? (
              backlinks.data.map((file) => (
                <Button
                  key={file.id}
                  size="sm"
                  variant="ghost"
                  justifyContent="start"
                  onClick={() => {
                    const sources = [
                      {
                        kind: 'file' as const,
                        source: file.id,
                        name: file.name,
                      },
                    ];
                    const position = { id: `block-${file.blockId}`, offset: 0 };
                    onOpen(sources, position);
                    setOpen(false);
                  }}
                >
                  <ConnectionFileIcon aria-hidden="true" />
                  <Text truncate>{file.name}</Text>
                </Button>
              ))
            ) : (
              <Text fontSize="sm">No saved Documents link here yet.</Text>
            )}
          </Stack>
        </XPopoverContent>
      </Portal>
    </Popover.Root>
  );
}
