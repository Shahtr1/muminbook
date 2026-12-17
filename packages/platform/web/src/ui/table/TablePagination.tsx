import { Button, Flex, Text } from '@chakra-ui/react';
import { ChevronLeftIcon, ChevronRightIcon } from '../icons/chakraIcons';
import { useSemanticColors } from '../theme/hooks/useSemanticColors';

export function TablePagination({
  page,
  hasNextPage,
  onPageChange,
}: {
  page: number;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
}) {
  const { surface, text } = useSemanticColors();
  return (
    <Flex
      as="nav"
      aria-label="Pagination"
      align="center"
      justify="space-between"
      gap={2}
    >
      <Button
        size="sm"
        variant="outline"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeftIcon aria-hidden="true" />
        Previous
      </Button>
      <Text
        fontSize="sm"
        color={text.secondary}
        bg={surface.subtle}
        borderRadius="md"
        px={3}
        py={1}
        whiteSpace="nowrap"
        aria-live="polite"
      >
        Page {page}
      </Text>
      <Button
        size="sm"
        variant="outline"
        disabled={!hasNextPage}
        onClick={() => onPageChange(page + 1)}
      >
        Next
        <ChevronRightIcon aria-hidden="true" />
      </Button>
    </Flex>
  );
}
