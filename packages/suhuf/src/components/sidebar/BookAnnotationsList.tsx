import { Button, Flex, Text } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { List, type RowComponentProps } from 'react-window';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import {
  annotationQueryKey,
  deleteBookAnnotation,
  getBookAnnotations,
  getPassageCitation,
  type BookAnnotation,
} from '../../suhuf.service';

export function BookAnnotationsList({
  mode,
}: {
  mode: 'highlights' | 'comments';
}) {
  const { text, border } = useSemanticColors();
  const queryClient = useQueryClient();
  const {
    openConnections,
    setConnectionReplacement,
    panels,
    surahs,
    suhuf,
    navigateToAyah,
  } = useSuhufWorkspaceContext();
  const [deleting, setDeleting] = useState<string>();
  const [error, setError] = useState('');
  const query = useInfiniteQuery({
    queryKey: [...annotationQueryKey, 'all'],
    queryFn: ({ signal, pageParam }) =>
      getBookAnnotations(undefined, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  const items = useMemo(
    () =>
      (query.data?.pages.flatMap((page) => page.items ?? []) ?? []).filter(
        (item) => (mode === 'comments' ? Boolean(item.comment) : !item.comment)
      ),
    [mode, query.data]
  );

  const open = useCallback(
    async (annotation: BookAnnotation) => {
      setError('');
      try {
        const current = await getPassageCitation(
          annotation.source,
          annotation.uuid
        );
        const address = current.citation.address;
        if (
          !('edition' in address) ||
          address.edition !== annotation.edition ||
          current.quotationText?.slice(
            annotation.offset,
            annotation.offset + annotation.selectedText.length
          ) !== annotation.selectedText
        ) {
          setError('This source wording changed. The annotation needs review.');
          return;
        }
      } catch {
        setError('Could not open this passage. Try again.');
        return;
      }
      const openTab = panels
        .flatMap((panel) => panel.tabs ?? [])
        .find(
          (tab) =>
            tab.fileType === 'reading' && tab.source === annotation.source
        );
      let previous = 0;
      for (const surah of [...surahs].sort((a, b) => a.uuid - b.uuid)) {
        if (annotation.uuid <= previous + surah.totalAyat) {
          if (openTab) {
            navigateToAyah(
              `${suhuf._id}:${openTab.id}`,
              surah.uuid,
              annotation.uuid - previous
            );
            return;
          }
          break;
        }
        previous += surah.totalAyat;
      }
      const sources = [
        {
          kind: 'book' as const,
          source: annotation.source,
          name: annotation.label.split(' · ')[0],
        },
      ];
      const position = {
        id: `ayah-${annotation.uuid}`,
        uuid: annotation.uuid,
        word: 0,
        offset: 0,
      };
      if (!openConnections(sources, position))
        setConnectionReplacement({ sources, position });
    },
    [
      navigateToAyah,
      openConnections,
      panels,
      setConnectionReplacement,
      suhuf._id,
      surahs,
    ]
  );

  const remove = useCallback(
    async (id: string) => {
      setDeleting(id);
      try {
        await deleteBookAnnotation(id);
        await queryClient.invalidateQueries({ queryKey: annotationQueryKey });
      } catch {
        setError('Could not delete the annotation. Try again.');
      } finally {
        setDeleting(undefined);
      }
    },
    [queryClient]
  );

  const Row = useCallback(
    ({ index, style, ariaAttributes }: RowComponentProps) => {
      const item = items[index];
      if (!item)
        return (
          <div style={style} {...ariaAttributes}>
            <Text fontSize="xs">Loading…</Text>
          </div>
        );
      return (
        <div style={style} {...ariaAttributes}>
          <Flex
            h="full"
            minW={0}
            direction="column"
            borderBottomWidth="1px"
            borderColor={border.default}
          >
            <Button
              variant="ghost"
              size="xs"
              h="auto"
              flex="1"
              minW={0}
              px="1"
              textAlign="start"
              whiteSpace="normal"
              justifyContent="start"
              onClick={() => void open(item)}
            >
              <Flex direction="column" minW={0} w="full" gap="1">
                <Text fontSize="xs" color={text.secondary} truncate>
                  {item.label}
                </Text>
                <Text
                  fontSize="xs"
                  fontWeight="medium"
                  lineClamp={2}
                  borderInlineStartWidth="3px"
                  borderColor={item.comment ? '#ea802a' : '#f1c95a'}
                  ps="1"
                >
                  {item.selectedText}
                </Text>
                {item.comment && (
                  <Text fontSize="xs" color={text.secondary} lineClamp={2}>
                    {item.comment}
                  </Text>
                )}
                {item.status === 'changed' && (
                  <Text fontSize="xs" color="orange.400">
                    Source changed
                  </Text>
                )}
              </Flex>
            </Button>
            <Button
              size="xs"
              variant="ghost"
              alignSelf="end"
              h="5"
              aria-label={`Delete annotation: ${item.selectedText}`}
              disabled={deleting === item._id}
              onClick={() => void remove(item._id)}
            >
              Delete
            </Button>
          </Flex>
        </div>
      );
    },
    [border.default, deleting, items, open, remove, text.secondary]
  );

  if (query.isPending)
    return (
      <Text fontSize="xs" color={text.secondary}>
        Loading…
      </Text>
    );
  if (query.isError)
    return (
      <Button size="xs" variant="ghost" onClick={() => void query.refetch()}>
        Retry annotations
      </Button>
    );
  if (!items.length && !query.hasNextPage)
    return (
      <Text fontSize="xs" color={text.secondary}>
        No {mode} yet.
      </Text>
    );

  return (
    <Flex direction="column" flex="1" minH={0} minW={0} w="full">
      {error && (
        <Text role="alert" fontSize="xs" color="red.400">
          {error}
        </Text>
      )}
      <List
        style={{ height: '100%', width: '100%' }}
        rowComponent={Row}
        rowProps={{}}
        rowCount={items.length + (query.hasNextPage ? 1 : 0)}
        rowHeight={112}
        overscanCount={2}
        onRowsRendered={({ stopIndex }) => {
          if (
            query.hasNextPage &&
            !query.isFetchingNextPage &&
            stopIndex >= items.length - 8
          )
            void query.fetchNextPage();
        }}
      />
    </Flex>
  );
}
