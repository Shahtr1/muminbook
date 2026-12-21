import { chakra, Popover, Portal } from '@chakra-ui/react';
import { useId, useSyncExternalStore, type ComponentProps } from 'react';
import type { ReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import { ReadingToolSidebar } from '@muminbook/web/reading/components/ReadingToolSidebar';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import {
  HiddenReadingToolbarsIcon,
  ReadingToolbarsIcon,
} from '../icons/ReadingToolbarsIcon';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';
import {
  workspaceHeaderActionWidth,
  workspaceHeaderEndInset,
} from './workspaceAppearance';

export function ConnectionReadingToolsToggle({
  passageStore,
  open,
  onOpenChange,
  alignWithWorkspaceHeader = false,
  textScale,
  onTextScaleChange,
  leadingActions,
}: {
  passageStore: ReadingPassageStore;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  alignWithWorkspaceHeader?: boolean;
  textScale?: number;
  onTextScaleChange?: (change: number) => void;
  leadingActions?: ComponentProps<typeof ReadingToolSidebar>['leadingActions'];
}) {
  const passage = useSyncExternalStore(
    passageStore.subscribe,
    passageStore.getPassage
  );
  const styles = useWorkspaceActionStyles();
  const triggerId = useId();
  if (!passage) return null;
  const ToolbarIcon = open ? ReadingToolbarsIcon : HiddenReadingToolbarsIcon;
  return (
    <Popover.Root
      ids={{ trigger: triggerId }}
      positioning={{ placement: 'top', gutter: 0 }}
      open={open}
      onOpenChange={({ open }) => onOpenChange(open)}
      autoFocus={false}
      closeOnInteractOutside={false}
      lazyMount
      unmountOnExit
    >
      <Tooltip
        ids={{ trigger: triggerId }}
        content="Connection reading controls"
        disabled={open}
        positioning={{ placement: 'top' }}
      >
        <Popover.Trigger asChild>
          <chakra.button
            type="button"
            aria-label="Connection reading controls"
            css={[
              styles,
              {
                w: `${workspaceHeaderActionWidth.base}px`,
                h: '40px',
                me: alignWithWorkspaceHeader
                  ? `${workspaceHeaderEndInset}px`
                  : undefined,
              },
            ]}
          >
            <ToolbarIcon size={20} aria-hidden="true" />
          </chakra.button>
        </Popover.Trigger>
      </Tooltip>
      <Portal>
        <Popover.Positioner>
          <XPopoverContent
            aria-label="Connection reading controls"
            minW="0"
            p="0"
            css={{
              '--popover-size': '34px',
              bg: 'transparent',
              borderWidth: 0,
              boxShadow: 'none',
            }}
          >
            <ReadingToolSidebar
              readOnly
              compactButtons
              passageStore={passageStore}
              textScale={textScale}
              onTextScaleChange={onTextScaleChange}
              leadingActions={leadingActions}
            />
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}
