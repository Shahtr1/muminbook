import type { AyahContent } from '@/features/reading/types';
import React, { type ReactNode, useEffect, useRef, useState } from 'react';
import { Box } from '@chakra-ui/react';
import { ChevronDownIcon, ChevronUpIcon } from '@chakra-ui/icons';

import { useReadingCursor } from '@/features/reading/hooks/useReadingCursor';
import { Loader } from '@/ui/Loader';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const ReadingContentLoader = ({
  source,
  divisionType,
  category,
  render,
}: {
  source: string;
  divisionType: string;
  category: string;
  render: (items: AyahContent[]) => ReactNode;
}) => {
  const [divisionNumber, setDivisionNumber] = useState(1);
  const [afterUuid, setAfterUuid] = useState<number>();
  const [beforeUuid, setBeforeUuid] = useState<number>();

  const contentRef = useRef<HTMLDivElement>(null);

  const { border, surface, icon } = useSemanticColors();

  const bgColor = surface.base;
  const iconHoverGray = icon.hover;

  // Reset when file changes
  useEffect(() => {
    setDivisionNumber(1); // your default anchor
    setAfterUuid(undefined);
    setBeforeUuid(undefined);
  }, [source]);

  const {
    data,
    isPending,
    isFetching,
    isError,
    hasNext,
    hasPrevious,
    nextCursor,
    prevCursor,
  } = useReadingCursor({
    source,
    divisionType,
    divisionNumber: afterUuid || beforeUuid ? undefined : divisionNumber,
    category,
    afterUuid,
    beforeUuid,
    limit: 40,
  });

  // Scroll to top when data changes
  useEffect(() => {
    if (!isFetching && contentRef.current?.parentElement) {
      contentRef.current.parentElement.scrollTop = 0;
    }
  }, [data, isFetching]);

  if (isPending) return <Loader />;
  if (isError) return <SomethingWentWrong />;

  const items = data?.data || [];

  const handleNext = () => {
    if (!nextCursor) return;
    setAfterUuid(nextCursor);
    setBeforeUuid(undefined);
  };

  const handlePrevious = () => {
    if (!prevCursor) return;
    setBeforeUuid(prevCursor);
    setAfterUuid(undefined);
  };

  return (
    <>
      {hasPrevious && (
        <Box
          h="25px"
          display="flex"
          alignItems="center"
          justifyContent="center"
          cursor="pointer"
          opacity={isFetching ? 0.6 : 1}
          pointerEvents={isFetching ? 'none' : 'auto'}
          onClick={handlePrevious}
          bgColor={bgColor}
          _hover={{ bg: iconHoverGray }}
          border="1px solid"
          borderColor={border.default}
        >
          <ChevronUpIcon fontSize="20px" />
        </Box>
      )}

      <Box flex={1} ref={contentRef}>
        {render(items)}
      </Box>

      {hasNext && (
        <Box
          h="25px"
          display="flex"
          alignItems="center"
          justifyContent="center"
          cursor="pointer"
          opacity={isFetching ? 0.6 : 1}
          pointerEvents={isFetching ? 'none' : 'auto'}
          onClick={handleNext}
          bgColor={bgColor}
          _hover={{ bg: iconHoverGray }}
          border="1px solid"
          borderColor={border.default}
        >
          <ChevronDownIcon fontSize="20px" />
        </Box>
      )}
    </>
  );
};
