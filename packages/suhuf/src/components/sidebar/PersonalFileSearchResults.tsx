import { Tooltip } from '@muminbook/web/ui/tooltip';
import { Box, Button, Flex, Stack, Text } from '@chakra-ui/react';
import {
  searchPersonalResources,
  type ResourceSearchMatch,
} from '@muminbook/web/files/resources';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useState } from 'react';
import { suhufFileTreeAppearance } from '../../suhufIdentity';
import { ConnectionFileIcon } from '../icons/ConnectionIcons';

export function PersonalFileSearchResults({
  query,
  onChoose,
  documentsOnly = false,
  search = searchPersonalResources,
}: {
  query: string;
  onChoose: (item: ResourceSearchMatch) => void;
  documentsOnly?: boolean;
  search?: typeof searchPersonalResources;
}) {
  const normalized = query.trim();
  const previewId = useId();
  const [term, setTerm] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setTerm(normalized), 250);
    return () => clearTimeout(timer);
  }, [normalized]);
  const results = useQuery({
    queryKey: [
      'resources',
      'search',
      search === searchPersonalResources ? 'account' : previewId,
      term,
    ],
    queryFn: ({ signal }) => search(term, signal),
    enabled: Boolean(term) && normalized === term,
    retry: false,
  });

  if (term !== normalized || results.isPending)
    return (
      <Text role="status" fontSize="xs">
        Searching My Files…
      </Text>
    );
  if (results.isError)
    return (
      <Flex gap="2" align="center">
        <Text role="status" fontSize="xs">
          Couldn’t search My Files.
        </Text>
        <Button
          size="xs"
          variant="ghost"
          onClick={() => void results.refetch()}
        >
          Retry
        </Button>
      </Flex>
    );
  const matches = documentsOnly
    ? results.data.matches.filter(
        (item) => item.type === 'folder' || item.fileFormat === 'document'
      )
    : results.data.matches;
  if (!matches.length && !results.data.hasMore)
    return (
      <Text role="status" fontSize="xs">
        No matching files or folders.
      </Text>
    );

  return (
    <PersonalFileResults
      matches={matches}
      hasMore={results.data.hasMore}
      onChoose={onChoose}
    />
  );
}

export function PersonalFileResults({
  matches,
  onChoose,
  hasMore = false,
}: {
  matches: ResourceSearchMatch[];
  onChoose: (item: ResourceSearchMatch) => void;
  hasMore?: boolean;
}) {
  const { text } = useSemanticColors();
  return (
    <Stack gap="1">
      {matches.map((item) => {
        const parent = item.path.split('/').slice(1, -1).join(' / ');
        return (
          <Button
            key={item._id}
            type="button"
            variant="ghost"
            justifyContent="start"
            textAlign="start"
            h="auto"
            minH="32px"
            gap="2"
            px="1.5"
            py="1"
            w="full"
            {...suhufFileTreeAppearance.row}
            onClick={() => onChoose(item)}
          >
            <Box
              as="span"
              aria-hidden="true"
              flexShrink={0}
              color={item.type === 'folder' ? text.secondary : undefined}
            >
              {item.type === 'folder' ? (
                <FolderSVG
                  dimensions={suhufFileTreeAppearance.folderIconSize}
                  outline={suhufFileTreeAppearance.outlineFolders}
                />
              ) : (
                <ConnectionFileIcon
                  size={suhufFileTreeAppearance.fileIconSize}
                />
              )}
            </Box>
            <Stack minW="0" gap="0.5" align="start">
              <Tooltip content={item.name}>
                <Text maxW="full" truncate fontSize="text13">
                  {item.name}
                </Text>
              </Tooltip>
              <Tooltip content={parent || 'My Files'}>
                <Text maxW="full" truncate fontSize="xs" color="fg.muted">
                  {parent || 'My Files'}
                </Text>
              </Tooltip>
            </Stack>
          </Button>
        );
      })}
      {hasMore && (
        <Text role="status" fontSize="xs">
          Refine your search to see more results.
        </Text>
      )}
    </Stack>
  );
}
