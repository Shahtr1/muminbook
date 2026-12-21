import { chakra, Popover, Portal } from '@chakra-ui/react';
import {
  ReadingToolSidebar,
  readOnlyReadingControlWidth as triggerWidth,
} from '@muminbook/web/reading/components/ReadingToolSidebar';
import type { ReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { useId, useSyncExternalStore } from 'react';
import {
  OpenConnectionReadingToolsIcon,
  CloseConnectionReadingToolsIcon,
} from '../icons/ConnectionIcons';
import { useWorkspaceActionStyles } from './hooks/useWorkspaceActionStyles';
import {
  workspaceHeaderActionWidth,
  workspaceHeaderEndInset,
} from './workspaceAppearance';

export function ConnectionReadingToolsMenu({
  passageStore,
  textScale,
  onTextScaleChange,
  alignWithWorkspaceHeader = false,
  open,
  onOpenChange,
}: {
  passageStore: ReadingPassageStore;
  textScale: number;
  onTextScaleChange?: (change: number) => void;
  alignWithWorkspaceHeader?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const passage = useSyncExternalStore(
    passageStore.subscribe,
    passageStore.getPassage
  );
  const styles = useWorkspaceActionStyles();
  const triggerId = useId();
  if (!passage) return null;
  const Arrow = open
    ? CloseConnectionReadingToolsIcon
    : OpenConnectionReadingToolsIcon;
  const endMargin = alignWithWorkspaceHeader
    ? {
        base: `${workspaceHeaderEndInset - (triggerWidth.base - workspaceHeaderActionWidth.base) / 2}px`,
        md: `${workspaceHeaderEndInset}px`,
      }
    : undefined;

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
                w: {
                  base: `${triggerWidth.base}px`,
                  md: `${triggerWidth.md}px`,
                },
                h: '40px',
                me: endMargin,
              },
            ]}
          >
            <Arrow size={20} aria-hidden="true" />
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
              '--popover-size': {
                base: `${triggerWidth.base + 2}px`,
                md: `${triggerWidth.md + 2}px`,
              },
            }}
          >
            <ReadingToolSidebar
              readOnly
              passageStore={passageStore}
              textScale={textScale}
              onTextScaleChange={onTextScaleChange}
            />
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}
