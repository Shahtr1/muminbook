import {
  Box,
  Button,
  chakra,
  Flex,
  Popover,
  Portal,
  Stack,
  Text,
} from '@chakra-ui/react';
import { getDocumentBacklinks } from '@muminbook/web/files/resources';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import {
  suhufScrollbarClassName,
  suhufScrollbarStyles,
} from '../scrollbar/SuhufScrollbar';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import {
  ConnectionFileIcon,
  DocumentLinksIcon,
  IncomingDocumentLinkIcon,
  LinkedDocumentTextIcon,
  OutgoingDocumentLinkIcon,
} from '../icons/ConnectionIcons';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import type { ConnectionSource, SuhufPosition } from '../../types';
import {
  documentCitations,
  isDocumentAddress,
  type DocumentAddress,
  type DocumentNode,
} from '@muminbook/core';
import { useFollowBookCitation } from '../../hooks/useFollowBookCitation';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export function DocumentBacklinks({
  fileId,
  content,
  iconOnly = false,
}: {
  fileId: string;
  content: DocumentNode;
  iconOnly?: boolean;
}) {
  const { openConnections, setConnectionReplacement } =
    useSuhufWorkspaceContext();
  const followCitation = useFollowBookCitation();
  return (
    <DocumentBacklinksMenu
      fileId={fileId}
      content={content}
      iconOnly={iconOnly}
      onFollow={(address) => void followCitation(address)}
      onOpen={(sources, position) => {
        if (!openConnections(sources, position))
          setConnectionReplacement({ sources, position });
      }}
    />
  );
}

export function DocumentBacklinksMenu({
  fileId,
  content,
  onOpen,
  onFollow,
  loadBacklinks = getDocumentBacklinks,
  iconOnly = false,
}: {
  fileId: string;
  content?: DocumentNode;
  onOpen: (sources: ConnectionSource[], position: SuhufPosition) => void;
  onFollow?: (address: DocumentAddress) => void;
  loadBacklinks?: typeof getDocumentBacklinks;
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const actionStyles = useWorkspaceActionStyles();
  const { surface } = useSemanticColors();
  const outgoing = new Map<
    string,
    { address: DocumentAddress; label: string; text: string }
  >();
  for (const { citation, blockId, text } of content
    ? documentCitations(content)
    : []) {
    if (!isDocumentAddress(citation.address)) continue;
    const key = JSON.stringify([blockId, citation.address]);
    const found = outgoing.get(key);
    if (found) found.text += text ?? '';
    else
      outgoing.set(key, {
        address: citation.address,
        label: citation.label,
        text: text ?? '',
      });
  }
  const backlinks = useQuery({
    queryKey: ['suhuf-document-backlinks', fileId],
    queryFn: ({ signal }) => loadBacklinks(fileId, signal),
    enabled: open || outgoing.size === 0,
    staleTime: 0,
    retry: false,
  });
  const incoming = Array.isArray(backlinks.data) ? backlinks.data : [];
  const invalidResponse = backlinks.isSuccess && !Array.isArray(backlinks.data);
  const hasLinks =
    open ||
    outgoing.size > 0 ||
    backlinks.isError ||
    invalidResponse ||
    incoming.length > 0;
  useEffect(() => {
    if (
      open &&
      backlinks.isSuccess &&
      incoming.length === 0 &&
      outgoing.size === 0
    )
      setOpen(false);
  }, [backlinks.isSuccess, incoming.length, open, outgoing.size]);
  if (!hasLinks) return null;
  return (
    <Popover.Root
      open={open}
      onOpenChange={({ open }) => setOpen(open)}
      positioning={{ placement: 'top-start' }}
    >
      {iconOnly ? (
        <Popover.Trigger asChild>
          <chakra.button
            type="button"
            aria-label="Links"
            title="Links"
            css={[actionStyles, { bg: surface.content }]}
          >
            <DocumentLinksIcon size={20} aria-hidden="true" />
          </chakra.button>
        </Popover.Trigger>
      ) : (
        <Popover.Trigger asChild>
          <Button size="xs" variant="ghost" alignSelf="start">
            Links
          </Button>
        </Popover.Trigger>
      )}
      <Portal>
        <Popover.Positioner>
          <XPopoverContent
            className={suhufScrollbarClassName}
            css={suhufScrollbarStyles}
            aria-label="Document links"
            maxH="min(60dvh, 320px)"
            overflowY="auto"
            size="lg"
            w="min(250px, calc(100vw - 16px))"
            p="3"
          >
            <Stack gap="2">
              {outgoing.size > 0 && (
                <Stack gap="1">
                  {[...outgoing].map(([key, { address, label, text }]) => (
                    <Button
                      key={key}
                      size="sm"
                      variant="ghost"
                      justifyContent="start"
                      h="auto"
                      py="1"
                      minW="0"
                      w="full"
                      title={text ? `${label}: ${text}` : label}
                      onClick={() => {
                        onFollow?.(address);
                        setOpen(false);
                      }}
                    >
                      <Box
                        as="span"
                        role="img"
                        aria-label="Outgoing link"
                        title="Outgoing link"
                        flexShrink={0}
                      >
                        <OutgoingDocumentLinkIcon aria-hidden="true" />
                      </Box>
                      <Stack gap="0.5" minW="0" w="full" align="start">
                        <Flex gap="1.5" align="center" minW="0" w="full">
                          <ConnectionFileIcon aria-hidden="true" />
                          <Text truncate>{label || 'Document'}</Text>
                        </Flex>
                        {text && (
                          <Flex gap="1.5" align="center" minW="0" w="full">
                            <LinkedDocumentTextIcon aria-hidden="true" />
                            <Text truncate fontSize="xs">
                              {text}
                            </Text>
                          </Flex>
                        )}
                      </Stack>
                    </Button>
                  ))}
                </Stack>
              )}
              {backlinks.isPending ? null : backlinks.isError ||
                invalidResponse ? (
                <Flex w="full" minH="80px" align="center" justify="center">
                  <SomethingWentWrong
                    transparent
                    onRetry={() => void backlinks.refetch()}
                  />
                </Flex>
              ) : (
                incoming.map((file) => (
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
                      const position = {
                        id: `block-${file.blockId}`,
                        offset: 0,
                      };
                      onOpen(sources, position);
                      setOpen(false);
                    }}
                  >
                    <Box
                      as="span"
                      role="img"
                      aria-label="Incoming link"
                      title="Incoming link"
                      flexShrink={0}
                    >
                      <IncomingDocumentLinkIcon aria-hidden="true" />
                    </Box>
                    <ConnectionFileIcon aria-hidden="true" />
                    <Text truncate>{file.name}</Text>
                  </Button>
                ))
              )}
            </Stack>
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}
