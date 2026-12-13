import { getFileDetails } from '@muminbook/web/files/resources';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { Link, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense } from 'react';
import { useWorkspacePosition } from '../../hooks/useWorkspacePosition';
import type { Direction } from '../../types';
import { legacyPanePositions } from '../../workspacePositionKey';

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
  const details = useQuery({
    queryKey: ['resource-file', id],
    queryFn: ({ signal }) => getFileDetails(id, signal),
    retry: false,
  });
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
  if (!fileUrl) return <Text>This file has no available content.</Text>;
  if (typeof preview.data === 'string') {
    return (
      <Suspense fallback={<Loader />}>
        <EditorViewPanel
          fileName={name}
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
