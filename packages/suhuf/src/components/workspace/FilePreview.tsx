import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { Flex, Link, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { useWorkspacePosition } from '../../hooks/useWorkspacePosition';
import { usePersonalFileDetails } from '../../hooks/usePersonalFileDetails';
import type { Direction } from '../../types';
import { legacyPanePositions } from '../../workspacePositionKey';
import { ConvertDocument } from './ConvertDocument';

const EditorViewPanel = lazy(() =>
  import('../panels/EditorViewPanel').then(({ EditorViewPanel }) => ({
    default: EditorViewPanel,
  }))
);

const DocumentFile = lazy(() =>
  import('./DocumentFile').then(({ DocumentFile }) => ({
    default: DocumentFile,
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

export function FilePreview({
  id,
  name,
  direction,
}: {
  id: string;
  name: string;
  direction: Direction;
}) {
  const identity = ['file', id];
  const { position, savePosition } = useWorkspacePosition(
    identity,
    undefined,
    legacyPanePositions(direction, identity)
  );
  const details = usePersonalFileDetails(id);
  const source = details.data?.fileUrl;
  const url = source && URL.canParse(source) ? new URL(source) : undefined;
  const fileUrl =
    url && ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
  const knownText = isTextType(details.data?.contentType);
  const preview = useQuery({
    queryKey: ['suhuf-file-preview', id, fileUrl],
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
  if (details.data?.fileFormat === 'document') {
    return (
      <Suspense fallback={<Loader />}>
        <DocumentFile
          id={id}
          name={name}
          position={position}
          onPositionChange={savePosition}
        />
      </Suspense>
    );
  }
  if (!fileUrl) return <Text>This file has no available content.</Text>;
  if (typeof preview.data === 'string') {
    return (
      <Flex direction="column" flex="1" minW="0" minH="0">
        {details.data?.path &&
          name.toLowerCase().endsWith('.txt') &&
          preview.data.length <= 20_000 && (
            <ConvertDocument
              name={name}
              path={details.data.path}
              text={preview.data}
            />
          )}
        <Suspense fallback={<Loader />}>
          <EditorViewPanel
            fileName={name}
            value={preview.data}
            readOnly
            position={position}
            onPositionChange={savePosition}
          />
        </Suspense>
      </Flex>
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
