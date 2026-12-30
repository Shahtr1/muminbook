import { chakra, Flex, Highlight, Text } from '@chakra-ui/react';
import {
  bookAnnotationText,
  hadithCollections,
  hadithEditionLanguage,
  isHadithCollection,
  matchBookAnnotationText,
} from '@muminbook/core';
import { Loader } from '@muminbook/web/ui/Loader';
import { NoMatchingResults } from '@muminbook/web/ui/NoMatchingResults';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  List,
  useDynamicRowHeight,
  type RowComponentProps,
} from 'react-window';
import { IoCloseOutline } from 'react-icons/io5';
import { LuPencil } from 'react-icons/lu';
import { EditBookComment } from '../workspace/EditBookComment';
import { suhufSidebarHover } from '../../suhufIdentity';
import { WorkspaceAction } from '../workspace/WorkspaceAction';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import {
  useDeleteBookAnnotation,
  useVisibleBookAnnotations,
  type VisibleBookAnnotation,
} from '../../hooks/useBookAnnotationChanges';
import {
  annotationQueryKey,
  getBookAnnotations,
  getPassageCitation,
  type BookAnnotation,
} from '../../suhuf.service';

function passageReference(label: string) {
  return label.split(' · ').at(-1) ?? label;
}

function AnnotationMatch({ text, query }: { text: string; query: string }) {
  if (!query) return text;
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  const excerpt = index > 16 ? `…${text.slice(index - 12)}` : text;
  return (
    <Highlight
      query={query}
      ignoreCase
      matchAll
      styles={{
        color: { base: 'yellow.800', _dark: 'yellow.300' },
        bg: 'transparent',
        p: 0,
      }}
    >
      {excerpt}
    </Highlight>
  );
}

export function BookAnnotationsList({
  mode,
  source,
}: {
  mode: 'highlights' | 'comments' | 'bookmarks';
  source?: string;
}) {
  const {
    openConnections,
    setConnectionReplacement,
    panels,
    surahs,
    suhuf,
    navigateToAyah,
  } = useSuhufWorkspaceContext();
  const { mutateAsync: deleteAnnotation } = useDeleteBookAnnotation();
  const toast = useXToast();
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<BookAnnotation>();
  const query = useInfiniteQuery({
    queryKey: [
      ...annotationQueryKey,
      mode === 'bookmarks' ? 'all-bookmarks' : 'all',
      ...(source ? [source] : []),
    ],
    queryFn: ({ signal, pageParam }) =>
      getBookAnnotations(
        source,
        pageParam,
        signal,
        mode === 'bookmarks' ? { type: 'bookmark' } : undefined
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  const annotations = useVisibleBookAnnotations(query.data, source);
  const items = useMemo(
    () =>
      annotations.filter((item) =>
        mode === 'comments'
          ? Boolean(item.comment) && item.type !== 'bookmark'
          : mode === 'bookmarks'
            ? item.type === 'bookmark'
            : !item.comment && item.type !== 'bookmark'
      ),
    [annotations, mode]
  );

  const open = useCallback(
    async (annotation: BookAnnotation) => {
      setError('');
      const language = hadithEditionLanguage(annotation.edition);
      try {
        const current = await getPassageCitation(
          annotation.source,
          annotation.uuid,
          undefined,
          language
        );
        const address = current.citation.address;
        const sourceText =
          'edition' in address && current.quotationText
            ? bookAnnotationText(current.quotationText, address.kind)
            : undefined;
        const end = annotation.offset + annotation.selectedText.length;
        const matches =
          sourceText?.slice(annotation.offset, end) === annotation.selectedText;
        const matchesLegacy =
          sourceText !== undefined &&
          current.quotationText?.slice(annotation.offset, end) ===
            annotation.selectedText &&
          matchBookAnnotationText(sourceText, annotation.selectedText)
            .status === 'matched';
        if (
          !('edition' in address) ||
          address.edition !== annotation.edition ||
          (annotation.type === 'bookmark'
            ? address.passage !== annotation.passage
            : !matches && !matchesLegacy)
        ) {
          setError(
            annotation.type === 'bookmark'
              ? 'The saved edition or passage changed. This bookmark needs review.'
              : 'This source wording changed. The annotation needs review.'
          );
          return;
        }
      } catch {
        setError('Could not open this passage. Try again.');
        return;
      }
      if (isHadithCollection(annotation.source)) {
        const sources = [
          {
            kind: 'book' as const,
            source: annotation.source,
            name: hadithCollections[annotation.source].title,
          },
        ];
        const position = {
          id: `hadith-${language ?? 'en'}-${annotation.uuid}`,
          uuid: annotation.uuid,
          offset: 0,
        };
        if (!openConnections(sources, position))
          setConnectionReplacement({ sources, position });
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
      setError('');
      try {
        await deleteAnnotation(id);
        if (mode === 'bookmarks') toast.success('Bookmark removed');
      } catch {
        setError('Could not delete the annotation. Try again.');
      }
    },
    [deleteAnnotation, mode, toast]
  );

  return (
    <BookAnnotationListView
      mode={mode}
      annotations={items}
      open={open}
      remove={remove}
      error={error}
      query={query}
      edit={(id) => setEditing(items.find((item) => item._id === id))}
    >
      {editing && (
        <EditBookComment
          id={editing._id}
          comment={editing.comment}
          onClose={() => setEditing(undefined)}
        />
      )}
    </BookAnnotationListView>
  );
}

type AnnotationRow = Pick<
  BookAnnotation,
  '_id' | 'label' | 'selectedText' | 'type'
> &
  Partial<Pick<VisibleBookAnnotation, 'comment' | 'pending' | 'status'>>;

export function BookAnnotationListView<T extends AnnotationRow>({
  mode,
  annotations,
  open,
  remove,
  edit,
  error,
  query,
  children,
}: {
  mode: 'highlights' | 'comments' | 'bookmarks';
  annotations: readonly T[];
  open: (item: T) => void | Promise<void>;
  remove: (id: string) => void | Promise<void>;
  edit?: (id: string) => void;
  error?: string;
  query?: {
    isError: boolean;
    isPending: boolean;
    hasNextPage: boolean;
    isFetching: boolean;
    fetchNextPage: () => Promise<unknown>;
    refetch: () => Promise<unknown>;
  };
  children?: ReactNode;
}) {
  const { text, border } = useSemanticColors();
  const [search, setSearch] = useState('');
  const term = search.trim();
  const items = useMemo(() => {
    const lowerTerm = term.toLowerCase();
    return annotations.filter(
      (item) =>
        !lowerTerm ||
        [item.label, item.selectedText, item.comment].some((value) =>
          value?.toLowerCase().includes(lowerTerm)
        )
    );
  }, [annotations, term]);
  const { fetchNextPage, hasNextPage, isFetching, isError } = query ?? {};
  useEffect(() => {
    if (term && hasNextPage && !isFetching && !isError) void fetchNextPage?.();
  }, [fetchNextPage, hasNextPage, isError, isFetching, term]);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: mode === 'comments' ? 104 : 76,
    key: `${mode}:${items.map((item) => item._id).join(',')}`,
  });
  const Row = useCallback(
    ({ index, style, ariaAttributes }: RowComponentProps) => {
      const item = items[index];
      if (!item)
        return (
          <div style={style} {...ariaAttributes}>
            <Loader role="status" aria-label="Loading more annotations" />
          </div>
        );
      return (
        <div style={style} {...ariaAttributes}>
          <Flex
            minW={0}
            direction="column"
            py={1}
            borderBottomWidth="1px"
            borderColor={border.default}
          >
            <Flex
              position="relative"
              minW={0}
              borderRadius="sm"
              _hover={{ bg: suhufSidebarHover }}
            >
              <chakra.button
                type="button"
                disabled={item.pending}
                aria-label={`${item.label} ${item.selectedText}${item.comment ? ` ${item.comment}` : ''}`}
                cursor="pointer"
                display="flex"
                flexDirection="column"
                alignItems="stretch"
                w="full"
                minW={0}
                p={1}
                textAlign="start"
                borderRadius="sm"
                onClick={() => void open(item)}
              >
                <Flex direction="column" minW={0} w="full" gap="1">
                  <Text
                    fontSize="xs"
                    color={text.secondary}
                    pe={item.comment ? '16' : '8'}
                    lineHeight="28px"
                    truncate
                  >
                    <AnnotationMatch
                      text={passageReference(item.label)}
                      query={term}
                    />
                  </Text>
                  <Text
                    fontSize="13px"
                    fontWeight="medium"
                    color={{ base: 'gray.700', _dark: 'whiteAlpha.800' }}
                    lineClamp={2}
                    borderInlineStartWidth="3px"
                    borderColor={item.comment ? '#ea802a' : '#f1c95a'}
                    ps="1"
                  >
                    <AnnotationMatch
                      text={
                        item.type === 'bookmark'
                          ? item.label.split(' · ')[0]
                          : item.selectedText
                      }
                      query={term}
                    />
                  </Text>
                  {item.comment && (
                    <Text fontSize="13px" color={text.primary} lineClamp={2}>
                      <AnnotationMatch text={item.comment} query={term} />
                    </Text>
                  )}
                  {item.status === 'changed' && (
                    <Text fontSize="xs" color="orange.400">
                      Source changed
                    </Text>
                  )}
                </Flex>
              </chakra.button>
              {item.comment && (
                <WorkspaceAction
                  label={`Edit comment: ${item.selectedText}`}
                  tooltip="Edit comment"
                  icon={LuPencil}
                  css={{
                    position: 'absolute',
                    top: '4px',
                    insetInlineEnd: '28px',
                    w: '28px',
                    h: '28px',
                  }}
                  disabled={item.pending}
                  onClick={() => edit?.(item._id)}
                />
              )}
              <WorkspaceAction
                label={
                  item.type === 'bookmark'
                    ? `Delete bookmark: ${item.label}`
                    : `Delete annotation: ${item.selectedText}`
                }
                tooltip={
                  item.type === 'bookmark'
                    ? 'Delete bookmark'
                    : 'Delete annotation'
                }
                icon={IoCloseOutline}
                close
                css={{
                  position: 'absolute',
                  top: '4px',
                  insetInlineEnd: 0,
                  w: '28px',
                  h: '28px',
                  bg: 'transparent',
                  _hover: { bg: 'transparent', color: border.error },
                }}
                disabled={item.pending}
                onClick={() => void remove(item._id)}
              />
            </Flex>
          </Flex>
        </div>
      );
    },
    [
      border.default,
      border.error,
      edit,
      items,
      open,
      remove,
      term,
      text.primary,
      text.secondary,
    ]
  );

  return (
    <Flex direction="column" flex="1" minH={0} minW={0} w="full" gap="2">
      <XSearch
        size="xs"
        placeholder={`Search ${mode}`}
        inputAriaLabel={`Search ${mode}`}
        value={search}
        onChange={setSearch}
        onClear={() => setSearch('')}
      />
      {error && (
        <Text role="alert" fontSize="xs" color="red.400">
          {error}
        </Text>
      )}
      {query?.isError ? (
        <SomethingWentWrong
          role="alert"
          transparent
          flex="1"
          minH={0}
          retryTarget="annotations"
          onRetry={() => void query.refetch()}
        />
      ) : !items.length && (query?.isPending || (term && hasNextPage)) ? (
        <Flex flex="1" minH={0} align="center" justify="center">
          <Loader role="status" aria-label="Loading annotations" />
        </Flex>
      ) : !items.length && !hasNextPage ? (
        term ? (
          <NoMatchingResults
            flex="1"
            minH={0}
            title={`No matching ${mode}`}
            fontSize="sm"
          />
        ) : mode === 'bookmarks' ? (
          <NoMatchingResults
            flex="1"
            minH={0}
            title="No bookmarks yet."
            fontSize="xs"
          />
        ) : (
          <Text fontSize="xs" color={text.secondary}>
            No {mode} yet.
          </Text>
        )
      ) : (
        <List
          style={{ flex: '1 1 0', minHeight: 0, width: '100%' }}
          rowComponent={Row}
          rowProps={{}}
          rowCount={items.length + (hasNextPage ? 1 : 0)}
          rowHeight={rowHeight}
          overscanCount={2}
          onRowsRendered={({ stopIndex }) => {
            if (
              !term &&
              hasNextPage &&
              !isFetching &&
              stopIndex >= items.length - 8
            )
              void fetchNextPage?.();
          }}
        />
      )}
      {children}
    </Flex>
  );
}
