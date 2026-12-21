import { Button, Stack, Text } from '@chakra-ui/react';
import type {
  ResourceSearchMatch,
  ResourceSummary,
  searchPersonalResources,
} from '@muminbook/web/files/resources';
import { useResources } from '@muminbook/web/files/hooks/useResources';
import {
  PersonalFileResults,
  PersonalFileSearchResults,
} from './PersonalFileSearchResults';

export const documentFolderPath = (path: string) =>
  path.split('/').map(encodeURIComponent).join('/');

export function DocumentPickerResults({
  query,
  folder,
  onFolderChange,
  onChoose,
  search,
}: {
  query: string;
  folder?: Pick<ResourceSearchMatch, 'name' | 'path'>;
  onFolderChange: (folder?: Pick<ResourceSearchMatch, 'name' | 'path'>) => void;
  onChoose: (file: ResourceSummary) => void;
  search?: typeof searchPersonalResources;
}) {
  const searching = Boolean(query.trim());
  const contents = useResources(
    !searching && folder ? documentFolderPath(folder.path) : null
  );
  const choose = (item: ResourceSearchMatch) => {
    if (item.type === 'folder') onFolderChange(item);
    else onChoose(item);
  };

  if (searching)
    return (
      <PersonalFileSearchResults
        documentsOnly
        query={query}
        search={search}
        onChoose={choose}
      />
    );
  if (!folder)
    return (
      <Text fontSize="xs">Search My Files by Document or folder name.</Text>
    );

  const matches = contents.resources
    .filter((item) => item.type === 'folder' || item.fileFormat === 'document')
    .map((item) => ({ ...item, path: `${folder.path}/${item.name}` }));
  return (
    <Stack gap="2">
      <Button
        size="xs"
        variant="ghost"
        alignSelf="start"
        onClick={() => onFolderChange()}
      >
        Back to My Files
      </Button>
      <Text fontSize="sm" fontWeight="semibold">
        {folder.name}
      </Text>
      {contents.isPending ? (
        <Text role="status" fontSize="xs">
          Loading folder…
        </Text>
      ) : contents.isError ? (
        <Button
          size="xs"
          variant="ghost"
          alignSelf="start"
          onClick={() => void contents.refetch()}
        >
          Retry loading folder
        </Button>
      ) : matches.length ? (
        <PersonalFileResults matches={matches} onChoose={choose} />
      ) : (
        <Text role="status" fontSize="xs">
          No Documents or folders here.
        </Text>
      )}
    </Stack>
  );
}
