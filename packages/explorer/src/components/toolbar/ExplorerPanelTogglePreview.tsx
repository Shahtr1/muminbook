import { Flex, Text } from '@chakra-ui/react';
import { useId, useState } from 'react';
import { ExplorerPanelToggle } from './ExplorerPanelToggle';

export function ExplorerPanelTogglePreview() {
  const [navigationOpen, setNavigationOpen] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const navigationId = useId();
  const detailsId = useId();

  return (
    <Flex
      role="group"
      aria-label="Explorer panel controls"
      direction="column"
      gap={2}
    >
      <Flex justify="space-between">
        <ExplorerPanelToggle
          side="left"
          label="Toggle sidebar"
          size="sm"
          controls={navigationId}
          expanded={navigationOpen}
          onClick={() => setNavigationOpen((open) => !open)}
        />
        <ExplorerPanelToggle
          side="right"
          label="Details"
          size="sm"
          controls={detailsId}
          expanded={detailsOpen}
          onClick={() => setDetailsOpen((open) => !open)}
        />
      </Flex>
      <Flex justify="space-between" minH="1.25rem">
        <Text id={navigationId} hidden={!navigationOpen} fontSize="sm">
          Navigation
        </Text>
        <Text id={detailsId} hidden={!detailsOpen} fontSize="sm" ms="auto">
          File details
        </Text>
      </Flex>
    </Flex>
  );
}
