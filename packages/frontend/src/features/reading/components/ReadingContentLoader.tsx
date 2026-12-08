import { Box, Button } from '@chakra-ui/react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { getReading } from '@/features/reading/api/reading.service';
import type { AyahContent, ReadingParams } from '@/features/reading/types';
import { suhufScrollbarClassName } from '@/features/suhuf/components/scrollbar/SuhufScrollbar';
import { Loader } from '@/ui/Loader';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';
import type { ReadingFlowViewport } from './reader/VirtualReadingFlow';

export function ReadingContentLoader({
  source,
  divisionType,
  category,
  prefetchDistance = 800,
  render,
}: {
  source: string;
  divisionType: string;
  category: string;
  prefetchDistance?: number;
  render: (items: AyahContent[], viewport: ReadingFlowViewport) => ReactNode;
}) {
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const limit = 40;
  const {
    data,
    isPending,
    isError,
    isFetchNextPageError,
    isFetching,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ['reading-pages', source, divisionType, category, limit],
    initialPageParam: { divisionType, divisionNumber: 1 } as ReadingParams,
    queryFn: ({ pageParam, signal }) =>
      getReading(source, { ...pageParam, category, limit }, signal),
    getNextPageParam: (
      lastPage,
      _pages,
      lastParam
    ): ReadingParams | undefined =>
      lastPage.hasNext &&
      lastPage.nextCursor !== null &&
      lastPage.nextCursor > (lastParam.afterUuid ?? -Infinity)
        ? { afterUuid: lastPage.nextCursor }
        : undefined,
    staleTime: Infinity,
  });

  const items = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data]
  );

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching && !isFetchNextPageError) {
      void fetchNextPage({ cancelRefetch: false });
    }
  }, [fetchNextPage, hasNextPage, isFetching, isFetchNextPageError]);

  return (
    <Box
      ref={setViewport}
      className={suhufScrollbarClassName}
      role="region"
      aria-label="Reading text"
      tabIndex={0}
      flex={1}
      minW={0}
      minH={0}
      overflowY="auto"
      overflowX="auto"
      css={{
        '& overflowAnchor': 'none',
        '& scrollbarGutter': 'stable',
      }}
    >
      {isPending && <Loader />}
      {isError && !data && <SomethingWentWrong />}
      {data &&
        viewport &&
        render(items, {
          viewport,
          prefetchDistance,
          onNearEnd: loadMore,
        })}
      {isFetchNextPageError && (
        <Button onClick={() => void fetchNextPage({ cancelRefetch: false })}>
          Retry loading more text
        </Button>
      )}
    </Box>
  );
}
