import { Box, Button } from '@chakra-ui/react';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { readingPagesOptions } from '../api/readingPagesOptions';
import type { AyahContent } from '../types';
import { Loader } from '../../ui/Loader';
import { SomethingWentWrong } from '../../ui/SomethingWentWrong';
import type { ReadingFlowViewport } from './reader/VirtualReadingFlow';

export function ReadingContentLoader({
  source,
  divisionType,
  divisionNumber,
  category,
  context,
  className,
  prefetchDistance = 800,
  initialPosition,
  onPositionChange,
  onPassageChange,
  recordInitialPosition,
  scrollLocked,
  followUuid,
  render,
}: {
  source: string;
  divisionType: string;
  divisionNumber: number;
  category: string;
  context?: 'true';
  className?: string;
  prefetchDistance?: number;
  render: (items: AyahContent[], viewport: ReadingFlowViewport) => ReactNode;
} & Pick<
  ReadingFlowViewport,
  | 'initialPosition'
  | 'onPositionChange'
  | 'onPassageChange'
  | 'recordInitialPosition'
  | 'scrollLocked'
  | 'followUuid'
>) {
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  // The keyed reader restores once. Later position saves should not re-render the text.
  const [restoredPosition] = useState(initialPosition);
  const [followAnchor, setFollowAnchor] = useState(followUuid);
  const resumeUuid = followAnchor ?? restoredPosition?.uuid;
  const {
    data,
    isPending,
    isError,
    isFetchNextPageError,
    isFetchPreviousPageError,
    isFetching,
    hasNextPage,
    fetchNextPage,
    hasPreviousPage,
    fetchPreviousPage,
    refetch,
  } = useInfiniteQuery(
    readingPagesOptions({
      source,
      divisionType,
      divisionNumber,
      category,
      context,
      resumeUuid,
    })
  );

  const items = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data]
  );

  useEffect(() => {
    if (followUuid === undefined || followUuid === resumeUuid || !data) return;
    // Pages already in the reader can follow in place. Seek only when playback leaves them.
    if (
      followUuid < (items[0]?.uuid ?? 0) ||
      followUuid > (items.at(-1)?.uuid ?? 0)
    )
      setFollowAnchor(followUuid);
  }, [followUuid, resumeUuid, data, items]);

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching && !isFetchNextPageError) {
      void fetchNextPage({ cancelRefetch: false });
    }
  }, [fetchNextPage, hasNextPage, isFetching, isFetchNextPageError]);
  const loadBefore = useCallback(() => {
    if (!hasPreviousPage || isFetchPreviousPageError) return true;
    if (isFetching) return false;
    void fetchPreviousPage({ cancelRefetch: false });
    return true;
  }, [
    fetchPreviousPage,
    hasPreviousPage,
    isFetching,
    isFetchPreviousPageError,
  ]);
  const anchorUuid = data?.pages.find(
    (page) => page.anchorUuid !== undefined
  )?.anchorUuid;

  return (
    <Box position="relative" flex={1} display="flex" minW={0} minH={0}>
      <Box
        ref={setViewport}
        className={className}
        dir={category === 'quran' ? 'rtl' : undefined}
        role="region"
        aria-label="Book text"
        tabIndex={0}
        flex={1}
        minW={0}
        minH={0}
        overflowY={scrollLocked ? 'hidden' : 'scroll'}
        overflowX="hidden"
        css={{ overflowAnchor: 'none' }}
      >
        {isPending && <Loader role="status" aria-label="Loading book text" />}
        {isError && !data && (
          <SomethingWentWrong onRetry={() => void refetch()} />
        )}
        {data &&
          viewport &&
          render(items, {
            viewport,
            prefetchDistance,
            onNearStart: loadBefore,
            onNearEnd: loadMore,
            hasMore: hasNextPage,
            initialPosition: restoredPosition,
            initialUuid: anchorUuid,
            recordInitialPosition,
            scrollLocked,
            followUuid,
            onPositionChange,
            onPassageChange,
          })}
        {isFetchNextPageError && (
          <Button onClick={() => void fetchNextPage({ cancelRefetch: false })}>
            Retry loading more text
          </Button>
        )}
      </Box>
      {isFetchPreviousPageError && (
        <Button
          position="absolute"
          top="2"
          left="50%"
          transform="translateX(-50%)"
          onClick={() => void fetchPreviousPage({ cancelRefetch: false })}
        >
          Retry loading earlier text
        </Button>
      )}
    </Box>
  );
}
