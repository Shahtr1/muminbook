import { Box, Button } from '@chakra-ui/react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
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
  className,
  prefetchDistance = 800,
  initialPosition,
  onPositionChange,
  render,
}: {
  source: string;
  divisionType: string;
  divisionNumber: number;
  category: string;
  className?: string;
  prefetchDistance?: number;
  render: (items: AyahContent[], viewport: ReadingFlowViewport) => ReactNode;
} & Pick<ReadingFlowViewport, 'initialPosition' | 'onPositionChange'>) {
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  // The keyed reader restores once. Later position saves should not re-render the text.
  const [restoredPosition] = useState(initialPosition);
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
      dir={category === 'quran' ? 'rtl' : undefined}
      role="region"
      aria-label="Book text"
      tabIndex={0}
      flex={1}
      minW={0}
      minH={0}
      overflowY="scroll"
      overflowX="hidden"
      css={{ overflowAnchor: 'none' }}
    >
      {isPending && <Loader />}
      {isError && !data && <SomethingWentWrong />}
      {data &&
        viewport &&
        render(items, {
          viewport,
          prefetchDistance,
          onNearEnd: loadMore,
          hasMore: hasNextPage,
          initialPosition: restoredPosition,
          onPositionChange,
        })}
      {isFetchNextPageError && (
        <Button onClick={() => void fetchNextPage({ cancelRefetch: false })}>
          Retry loading more text
        </Button>
      )}
    </Box>
  );
}
