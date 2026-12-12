import type { Direction, SuhufPanel } from '../../types';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import { Box, Flex, Popover, Text } from '@chakra-ui/react';

import { Tooltip } from '@muminbook/web/ui/tooltip';
import { RiCloseCircleFill, RiInformationFill } from 'react-icons/ri';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { useQueryClient } from '@tanstack/react-query';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export const PanelHeader = ({
  id,
  direction,
}: {
  id: string;
  direction: Direction;
}) => {
  const { surface, border } = useSemanticColors();
  const queryClient = useQueryClient();
  const books = queryClient.getQueryData<BookCatalogEntry[]>(['books']) || [];

  const book = books.find((r) => r.uuid === id);

  const { panels, updatePanels } = useSuhufWorkspaceContext();

  const bgColor = surface.base;
  const borderColor = border.subtle;

  const { label, description } = book || {};

  const panelNavHeight = '32px';

  const closeReading = (e) => {
    e.stopPropagation();

    const updatedPanels = panels.map<SuhufPanel>((panel) =>
      panel.source === id && panel.direction === direction
        ? {
            ...panel,
            source: undefined,
            scrollPosition: undefined,
            fileType: 'none',
          }
        : panel
    );

    updatePanels(updatedPanels);
  };

  const handleInfoClick = (e) => {
    e.stopPropagation();
  };

  return (
    <Flex
      h={panelNavHeight}
      flexShrink={0}
      borderBottom="1px solid"
      borderColor={borderColor}
      bgColor={bgColor}
      justify="space-between"
      align="center"
      gap={5}
      px={2}
    >
      <Text fontSize="11px" fontWeight="medium" lineClamp={1}>
        {label}
      </Text>

      <Flex gap={1}>
        <Popover.Root
          positioning={{
            placement: 'bottom',
          }}
        >
          <Popover.Trigger asChild>
            <Box cursor="pointer" color="brand.500" asChild>
              <button aria-label="About this book" onClick={handleInfoClick}>
                <RiInformationFill size="12px" />
              </button>
            </Box>
          </Popover.Trigger>

          <Popover.Positioner>
            <Popover.Content
              maxW="250px"
              fontSize="xs"
              border="1px solid"
              borderColor={borderColor}
              borderRadius="sm"
            >
              <Popover.Arrow bgColor={bgColor} />
              <Popover.Body bgColor={bgColor}>{description}</Popover.Body>
            </Popover.Content>
          </Popover.Positioner>
        </Popover.Root>

        <Tooltip
          variant="inverted"
          content="Close book"
          positioning={{
            placement: 'bottom',
          }}
        >
          <Box
            cursor="pointer"
            _hover={{ color: 'red.500' }}
            color="red.600"
            asChild
          >
            <button aria-label="Close book" onClick={closeReading}>
              <RiCloseCircleFill size="12px" />
            </button>
          </Box>
        </Tooltip>
      </Flex>
    </Flex>
  );
};
