import { Box, Button } from '@chakra-ui/react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { readingPagesOptions } from '@/features/reading/api/readingPagesOptions';
import type { AyahContent } from '@/features/reading/types';
import { Loader } from '@/ui/Loader';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';
import type { ReadingFlowViewport } from './reader/VirtualReadingFlow';

export function ReadingContentLoader({
  source,
  divisionType,
  divisionNumber,
  category,
  className,
  prefetchDistance = 800,
  render,
}: {
  source: string;
  divisionType: string;
  divisionNumber: number;
  category: string;
  className?: string;
  prefetchDistance?: number;
  render: (items: AyahContent[], viewport: ReadingFlowViewport) => ReactNode;
}) {
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const {
    data,
    isPending,
    isError,
    isFetchNextPageError,
    isFetching,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteQuery(
    readingPagesOptions({ source, divisionType, divisionNumber, category })
  );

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
      className={className}
      role="region"
      aria-label="Reading text"
      tabIndex={0}
      flex={1}
      minW={0}
      minH={0}
      overflowY="auto"
      overflowX="auto"
      css={{ overflowAnchor: 'none', scrollbarGutter: 'stable' }}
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
