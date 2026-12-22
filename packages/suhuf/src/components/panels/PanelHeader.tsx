import { Box, Popover, Portal } from '@chakra-ui/react';
import { LuInfo } from 'react-icons/lu';
import { useWorkspaceActionStyles } from '../workspace/hooks/useWorkspaceActionStyles';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import {
  suhufScrollbarClassName,
  suhufScrollbarStyles,
} from '../scrollbar/SuhufScrollbar';

export function PanelHeader({ description }: { description?: string }) {
  const styles = useWorkspaceActionStyles();
  return (
    <Popover.Root positioning={{ placement: 'bottom' }}>
      <Popover.Trigger asChild>
        <Box css={styles} asChild>
          <button type="button" aria-label="About this book">
            <LuInfo size={20} aria-hidden="true" />
          </button>
        </Box>
      </Popover.Trigger>
      <Portal>
        <Popover.Positioner>
          <XPopoverContent
            className={suhufScrollbarClassName}
            css={suhufScrollbarStyles}
            aria-label="About this book"
            showArrow
            maxW="250px"
            maxH="min(50dvh, var(--available-height))"
            overflowY="auto"
            fontSize="xs"
          >
            <Popover.Body>{description}</Popover.Body>
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}
