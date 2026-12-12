import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { getFileDetails } from '@muminbook/web/files/resources';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Button, Flex, Link, Tabs, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { useWorkspacePosition } from '../../hooks/useWorkspacePosition';
import { suhufActiveAccent } from '../../suhufIdentity';
import type { SuhufLayout } from '../../types';

const workspaceTab = 'workspace';
type FileTab = NonNullable<SuhufLayout['fileTabs']>[number];

const EditorViewPanel = lazy(() =>
  import('../panels/EditorViewPanel').then(({ EditorViewPanel }) => ({
    default: EditorViewPanel,
  }))
);

function isTextType(type?: string) {
  const mime = type?.split(';')[0].trim().toLowerCase();
  return (
    mime &&
    (mime.startsWith('text/') ||
      [
        'application/json',
        'application/javascript',
        'application/xml',
      ].includes(mime))
  );
}

function FilePreview({ file }: { file: FileTab }) {
  const { position, savePosition } = useWorkspacePosition(['file', file.id]);
  const details = useQuery({
    queryKey: ['resource-file', file.id],
    queryFn: ({ signal }) => getFileDetails(file.id, signal),
    retry: false,
  });
  const source = details.data?.fileUrl;
  const url = source && URL.canParse(source) ? new URL(source) : undefined;
  const fileUrl =
    url && ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
  const knownText = isTextType(details.data?.contentType);
  const preview = useQuery({
    queryKey: ['suhuf-file-preview', file.id, fileUrl],
    enabled: Boolean(fileUrl) && knownText !== false,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(fileUrl!, { signal, credentials: 'omit' });
      if (!response.ok) throw new Error('Unable to load file');
      if (
        !knownText &&
        !isTextType(response.headers.get('content-type') ?? undefined)
      ) {
        return null;
      }
      return response.text();
    },
  });

  if (details.isPending || (preview.isFetching && preview.isPending))
    return <Loader />;
  if (details.isError) return <SomethingWentWrong />;
  if (!fileUrl) return <Text>This file has no available content.</Text>;
  if (typeof preview.data === 'string') {
    return (
      <Suspense fallback={<Loader />}>
        <EditorViewPanel
          fileName={file.name}
          value={preview.data}
          readOnly
          position={position}
          onPositionChange={savePosition}
        />
      </Suspense>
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
  const { border, surface } = useSemanticColors();
  const workspaceTrigger = useRef<HTMLButtonElement>(null);
  const tabList = useRef<HTMLDivElement>(null);
  const activeFile = personalFiles.find(
    ({ id }) => id === activePersonalFileId
  );
  const tabValue = activeFile ? `file-${activeFile.id}` : workspaceTab;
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
      variant="plain"
      size="sm"
      _horizontal={{ display: 'flex' }}
      flexDirection="column"
      minW={0}
      minH={0}
      flex="1"
    >
      {hasFiles && (
        <Tabs.List
          ref={tabList}
          aria-label="Suhuf files"
          overflowX="auto"
          flexShrink={0}
          bg={surface.base}
          borderBottomWidth="1px"
          borderColor={surface.gutter}
          css={{
            '& [role=tab]': {
              borderRadius: 0,
              borderInlineEndWidth: '1px',
              borderInlineEndColor: surface.gutter,
              borderTopWidth: '2px',
              borderTopColor: 'transparent',
            },
            '& [aria-selected=true]': {
              bg: surface.content,
              borderTopColor: suhufActiveAccent,
            },
          }}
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
              key={file.id}
              value={`file-${file.id}`}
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
        display={activeFile ? 'none' : 'flex'}
        flex="1"
        minH={0}
        overflow="hidden"
        p={0}
      >
        {children}
      </Tabs.Content>
      {activeFile && (
        <Tabs.Content
          key={activeFile.id}
          value={tabValue}
          p={0}
          minH={0}
          overflow="hidden"
          flex="1"
          display="flex"
          flexDirection="column"
          bg={surface.content}
        >
          <Flex
            align="center"
            gap={2}
            justify="space-between"
            borderBottomWidth="1px"
            borderColor={border.subtle}
            px={3}
            py={1}
            flexShrink={0}
          >
            <Text truncate>{activeFile.name}</Text>
            <Button
              size="xs"
              variant="ghost"
              flexShrink={0}
              onClick={() => {
                closePersonalFile(activeFile.id);
                workspaceTrigger.current?.focus();
              }}
            >
              Close file
            </Button>
          </Flex>
          <FilePreview file={activeFile} />
        </Tabs.Content>
      )}
    </Tabs.Root>
  );
}
