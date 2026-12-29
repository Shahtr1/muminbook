import { Tooltip } from '@muminbook/web/ui/tooltip';
import { Box, Button, Flex } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import { dashboardGlass } from './dashboardAppearance';

export type DashboardTone = 'amber' | 'jade' | 'blue' | 'coral' | 'olive';

export function DashboardTile({
  tone,
  children,
}: {
  tone: DashboardTone;
  children: ReactNode;
}) {
  return (
    <Flex
      className="dashboard-card"
      data-tone={tone}
      css={dashboardGlass}
      direction="column"
      h="full"
      minW={0}
    >
      {children}
    </Flex>
  );
}

export function DashboardAppTile({
  title,
  tone,
  children,
  onOpen,
}: {
  title: string;
  tone: DashboardTone;
  children: ReactNode;
  onOpen: () => void;
}) {
  return (
    <DashboardTile tone={tone}>
      <Tooltip content={title}>
        <Button
          className="dashboard-app-link"
          data-dashboard-drag-surface=""
          variant="plain"
          onClick={onOpen}
          aria-label={title}
        >
          <Box className="dashboard-app-icon" aria-hidden="true">
            {children}
          </Box>
        </Button>
      </Tooltip>
    </DashboardTile>
  );
}
