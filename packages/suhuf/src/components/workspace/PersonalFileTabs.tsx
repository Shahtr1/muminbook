import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import type { Resource } from '@muminbook/web/files/types';
import { getFileDetails } from '@muminbook/web/files/resources';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Box, Button, Flex, Link, Tabs, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, type ReactNode } from 'react';

const workspaceTab = 'workspace';

function FilePreview({ file }: { file: Resource }) {
  const details = useQuery({
    queryKey: ['resource-file', file._id],
    queryFn: ({ signal }) => getFileDetails(file._id, signal),
    retry: false,
  });
  const source = details.data?.fileUrl;
  const url = source && URL.canParse(source) ? new URL(source) : undefined;
  const fileUrl =
    url && ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
  const knownText = details.data?.contentType
    ?.toLowerCase()
    .startsWith('text/');
  const preview = useQuery({
    queryKey: ['suhuf-file-preview', file._id, fileUrl],
    enabled: Boolean(fileUrl) && knownText !== false,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(fileUrl!, { signal, credentials: 'omit' });
      if (!response.ok) throw new Error('Unable to load file');
      if (
        !knownText &&
        !response.headers.get('content-type')?.startsWith('text/')
      ) {
        return null;
      }
      return response.text();
    },
  });

  if (details.isPending) return <Text role="status">Loading file…</Text>;
  if (details.isError)
    return <Text role="status">Couldn’t open this file.</Text>;
  if (!fileUrl) return <Text>This file has no available content.</Text>;
  if (preview.isFetching && preview.isPending)
    return <Text role="status">Loading file…</Text>;
  if (typeof preview.data === 'string') {
    return (
      <Box as="pre" whiteSpace="pre-wrap" overflowWrap="anywhere">
        {preview.data}
      </Box>
    );
  }

  return (
    <>
      <Text>
        {preview.isError
          ? 'Couldn’t load this preview.'
          : 'A preview is unavailable for this file type.'}
      </Text>
      <Link href={fileUrl} target="_blank" rel="noopener noreferrer">
        Open file in a new tab
      </Link>
    </>
  );
}

export function PersonalFileTabs({ children }: { children: ReactNode }) {
  const {
    personalFiles,
    activePersonalFileId,
    setActivePersonalFileId,
    closePersonalFile,
  } = useSuhufWorkspaceContext();
  const { border } = useSemanticColors();
  const workspaceTrigger = useRef<HTMLButtonElement>(null);
  const tabList = useRef<HTMLDivElement>(null);
  const activeFile = personalFiles.find(
    ({ _id }) => _id === activePersonalFileId
  );
  const tabValue = activeFile ? `file-${activeFile._id}` : workspaceTab;
  const hasFiles = personalFiles.length > 0;

  useEffect(() => {
    tabList.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [tabValue]);

  return (
    <Tabs.Root
      value={tabValue}
      onValueChange={({ value }) =>
        setActivePersonalFileId(
          value === workspaceTab ? undefined : value.slice(5)
        )
      }
      variant="line"
      size="sm"
      display={hasFiles ? 'flex' : 'contents'}
      flexDirection="column"
      minW={0}
      flex="1"
    >
      {hasFiles && (
        <Tabs.List
          ref={tabList}
          aria-label="Suhuf files"
          overflowX="auto"
          flexShrink={0}
        >
          <Tabs.Trigger
            ref={workspaceTrigger}
            value={workspaceTab}
            flexShrink={0}
          >
            Workspace
          </Tabs.Trigger>
          {personalFiles.map((file) => (
            <Tabs.Trigger
              key={file._id}
              value={`file-${file._id}`}
              flexShrink={0}
              maxW="100%"
            >
              <Text as="span" truncate>
                {file.name}
              </Text>
            </Tabs.Trigger>
          ))}
        </Tabs.List>
      )}
      <Tabs.Content
        value={workspaceTab}
        display={activeFile ? 'none' : hasFiles ? 'flex' : 'contents'}
        flex="1"
        minH={0}
        p={0}
      >
        {children}
      </Tabs.Content>
      {activeFile && (
        <Tabs.Content value={tabValue} p={0} minH={0} overflow="auto" flex="1">
          <Flex
            align="center"
            gap={2}
            justify="space-between"
            borderBottomWidth="1px"
            borderColor={border.subtle}
            px={3}
            py={1}
          >
            <Text truncate>{activeFile.name}</Text>
            <Button
              size="xs"
              variant="ghost"
              flexShrink={0}
              onClick={() => {
                closePersonalFile(activeFile._id);
                workspaceTrigger.current?.focus();
              }}
            >
              Close file
            </Button>
          </Flex>
          <Box p={3}>
            <FilePreview file={activeFile} />
          </Box>
        </Tabs.Content>
      )}
    </Tabs.Root>
  );
}
