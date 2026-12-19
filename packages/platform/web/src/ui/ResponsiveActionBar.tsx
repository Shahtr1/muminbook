import {
  Button,
  Flex,
  IconButton,
  Popover,
  Portal,
  Stack,
  type ButtonProps,
  type IconButtonProps,
} from '@chakra-ui/react';
import { useState, type ReactNode } from 'react';
import { EllipsisVerticalIcon } from './icons/EllipsisVerticalIcon';
import { useParentWidth } from './hooks/useParentWidth';
import { Tooltip } from './tooltip';
import { XPopoverContent } from './XPopoverContent';

export type ResponsiveAction = {
  id: string;
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  danger?: boolean;
};

export function ResponsiveActionBar({
  actions,
  label,
  overflowLabel,
  maxVisible,
  buttonSize = 28,
  gap = 2,
  appearance,
}: {
  actions: readonly ResponsiveAction[];
  label: string;
  overflowLabel: string;
  maxVisible: number;
  buttonSize?: number;
  gap?: number;
  appearance?: {
    iconButton?: IconButtonProps;
    popoverButton?: ButtonProps;
  };
}) {
  const [ref, width] = useParentWidth();
  const [open, setOpen] = useState(false);
  const slots = Math.floor((width + gap) / (buttonSize + gap));
  const hasOverflow = actions.length > Math.min(maxVisible, slots);
  const visibleCount = hasOverflow
    ? Math.max(0, Math.min(maxVisible, slots - 1))
    : actions.length;
  if (open && !hasOverflow) setOpen(false);

  const iconButton = (label: string, icon: ReactNode, onClick?: () => void) => (
    <IconButton
      type="button"
      aria-label={label}
      variant="ghost"
      size="2xs"
      {...appearance?.iconButton}
      boxSize={`${buttonSize}px`}
      minW={`${buttonSize}px`}
      flexShrink={0}
      onClick={onClick}
    >
      {icon}
    </IconButton>
  );

  return (
    <Flex
      ref={ref}
      role="group"
      aria-label={label}
      flex={`1 0 ${buttonSize}px`}
      minW={0}
      align="center"
      justify="flex-end"
      gap={`${gap}px`}
    >
      {actions.slice(0, visibleCount).map((action) => (
        <Tooltip key={action.id} content={action.label} showArrow>
          {iconButton(action.label, action.icon, action.onSelect)}
        </Tooltip>
      ))}
      {hasOverflow && (
        <Popover.Root
          open={open}
          onOpenChange={({ open }) => setOpen(open)}
          positioning={{ placement: 'bottom-end', gutter: 6 }}
          lazyMount
          unmountOnExit
        >
          <Popover.Trigger asChild>
            {iconButton(
              overflowLabel,
              <EllipsisVerticalIcon aria-hidden="true" />
            )}
          </Popover.Trigger>
          <Portal>
            <Popover.Positioner>
              <XPopoverContent
                aria-label={overflowLabel}
                showArrow
                w="max-content"
                size="lg"
              >
                <Stack
                  gap={0}
                  p="1"
                  overflowY="auto"
                  maxH="var(--available-height)"
                >
                  {actions.slice(visibleCount).map((action) => (
                    <Button
                      key={action.id}
                      type="button"
                      size="sm"
                      variant="ghost"
                      justifyContent="flex-start"
                      {...appearance?.popoverButton}
                      color={
                        action.danger
                          ? 'fg.error'
                          : appearance?.popoverButton?.color
                      }
                      onClick={() => {
                        setOpen(false);
                        action.onSelect();
                      }}
                    >
                      {action.icon}
                      {action.label}
                    </Button>
                  ))}
                </Stack>
              </XPopoverContent>
            </Popover.Positioner>
          </Portal>
        </Popover.Root>
      )}
    </Flex>
  );
}
