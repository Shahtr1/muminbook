import {
  Button,
  Collapsible,
  Flex,
  Icon,
  IconButton,
  Popover,
  Portal,
  Stack,
  Text,
  type ButtonProps,
  type IconButtonProps,
  type TextProps,
} from '@chakra-ui/react';
import { useId, useState, type ReactElement, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { LuCheck, LuChevronDown } from 'react-icons/lu';
import { EllipsisVerticalIcon } from './icons/EllipsisVerticalIcon';
import { useParentWidth } from './hooks/useParentWidth';
import { Tooltip } from './tooltip';
import { XPopoverContent } from './XPopoverContent';

type ActionIdentity = { id: string; label: string; icon: ReactNode };

export type ResponsiveAction = ActionIdentity & {
  onSelect: () => void;
  danger?: boolean;
  pressed?: boolean;
  showPressedIndicator?: boolean;
  disabled?: boolean;
  hint?: string;
  labelStyle?: TextProps;
};

export type ResponsiveActionGroup = ActionIdentity & {
  actions: readonly Entry[];
  expandPriority?: number;
  renderMenu?: (close: () => void) => ReactNode;
};

type Entry = ResponsiveAction | ResponsiveActionGroup;
type Appearance = {
  iconButton?: IconButtonProps;
  popoverButton?: ButtonProps;
  tooltipPlacement?: 'top' | 'bottom';
  showPopoverArrow?: boolean;
  showGroupChevrons?: boolean;
};

function ActionPopover({
  label,
  trigger,
  children,
  open,
  onOpenChange,
  tooltipPlacement,
  showArrow = true,
}: {
  label: string;
  trigger: ReactElement;
  children: (close: () => void) => ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tooltipPlacement?: Appearance['tooltipPlacement'];
  showArrow?: boolean;
}) {
  const triggerId = useId();
  const button = <Popover.Trigger asChild>{trigger}</Popover.Trigger>;
  return (
    <Popover.Root
      open={open}
      ids={{ trigger: triggerId }}
      onOpenChange={({ open }) => onOpenChange(open)}
      positioning={{ placement: 'bottom-end', gutter: 6 }}
      lazyMount
      unmountOnExit
      immediate
    >
      {tooltipPlacement ? (
        <Tooltip
          content={label}
          placement={tooltipPlacement}
          disabled={open}
          ids={{ trigger: triggerId }}
        >
          {button}
        </Tooltip>
      ) : (
        button
      )}
      <Portal>
        <Popover.Positioner>
          <XPopoverContent
            aria-label={label}
            showArrow={showArrow}
            w="max-content"
            size="lg"
            p="1"
            overflow="hidden"
            maxH="var(--available-height)"
            _closed={{ pointerEvents: 'none' }}
          >
            <Stack
              gap={0}
              p="0"
              overflowY="auto"
              maxH="calc(var(--available-height) - 8px)"
            >
              {children(() => onOpenChange(false))}
            </Stack>
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}

function ActionMenuRow({
  action,
  close,
  appearance,
}: {
  action: ResponsiveAction;
  close: () => void;
  appearance?: Appearance;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      justifyContent="flex-start"
      {...appearance?.popoverButton}
      aria-pressed={action.pressed}
      disabled={action.disabled}
      color={action.danger ? 'fg.error' : appearance?.popoverButton?.color}
      onClick={() => {
        // Finish dismissal before an action focuses or updates its destination.
        flushSync(close);
        action.onSelect();
      }}
    >
      {action.icon}
      {action.labelStyle ? (
        <Text as="span" {...action.labelStyle}>
          {action.label}
        </Text>
      ) : (
        action.label
      )}
      {action.pressed !== undefined &&
        action.showPressedIndicator !== false && (
          <Icon
            as={LuCheck}
            aria-hidden="true"
            data-action-checked={action.pressed ? '' : undefined}
            marginInlineStart="auto"
            flexShrink={0}
            visibility={action.pressed ? 'visible' : 'hidden'}
          />
        )}
    </Button>
  );
}

function ActionMenuEntries({
  entries,
  close,
  appearance,
}: {
  entries: readonly Entry[];
  close: () => void;
  appearance?: Appearance;
}) {
  return entries.map((entry) =>
    'actions' in entry ? (
      <Collapsible.Root key={entry.id}>
        <Collapsible.Trigger asChild>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            w="full"
            justifyContent="flex-start"
            {...appearance?.popoverButton}
          >
            {entry.icon}
            {entry.label}
            {appearance?.showGroupChevrons && (
              <Collapsible.Indicator asChild>
                <Icon
                  as={LuChevronDown}
                  aria-hidden="true"
                  data-action-group-chevron=""
                  marginInlineStart="auto"
                  flexShrink={0}
                  rotate="-90deg"
                  _rtl={{ rotate: '90deg' }}
                  _open={{ rotate: '0deg' }}
                />
              </Collapsible.Indicator>
            )}
          </Button>
        </Collapsible.Trigger>
        <Collapsible.Content>
          <Stack ps="3" gap={0}>
            {entry.renderMenu ? (
              entry.renderMenu(close)
            ) : (
              <ActionMenuEntries
                entries={entry.actions}
                close={close}
                appearance={appearance}
              />
            )}
          </Stack>
        </Collapsible.Content>
      </Collapsible.Root>
    ) : (
      <ActionMenuRow
        key={entry.id}
        action={entry}
        close={close}
        appearance={appearance}
      />
    )
  );
}

export function ResponsiveActionBar({
  actions,
  leadingButton,
  label,
  overflowLabel,
  maxVisible,
  buttonSize = 28,
  gap = 2,
  align = 'end',
  appearance,
}: {
  actions: readonly Entry[];
  leadingButton?: ReactNode;
  label: string;
  overflowLabel: string;
  maxVisible: number;
  buttonSize?: number;
  gap?: number;
  align?: 'start' | 'end';
  appearance?: Appearance;
}) {
  const [openPopover, setOpenPopover] = useState<string>();
  const changePopover = (id: string, open: boolean) => {
    setOpenPopover((current) =>
      open ? id : current === id ? undefined : current
    );
  };
  const [ref, width] = useParentWidth();
  const reservedSlots = leadingButton ? 1 : 0;
  const slots = Math.max(
    0,
    Math.floor((width + gap) / (buttonSize + gap)) - reservedSlots
  );
  const capacity = Math.min(maxVisible, slots);
  const hasOverflow = actions.length > capacity;
  const visibleCount = hasOverflow
    ? Math.max(0, Math.min(maxVisible, slots - 1))
    : actions.length;
  const visible = actions.slice(0, visibleCount);
  let spare = hasOverflow ? 0 : capacity - visible.length;
  const expanded = new Set<string>();
  const expandable = visible.flatMap((entry) =>
    'actions' in entry && entry.expandPriority !== undefined
      ? [{ entry, priority: entry.expandPriority }]
      : []
  );
  for (const { entry } of expandable.sort(
    (first, second) => first.priority - second.priority
  )) {
    const additional = entry.actions.length - 1;
    // Keep the whole category together and preserve space for higher-priority groups.
    if (additional > spare) break;
    expanded.add(entry.id);
    spare -= additional;
  }
  const visibleEntries = visible.flatMap<Entry>((entry) =>
    'actions' in entry && expanded.has(entry.id) ? entry.actions : [entry]
  );

  const iconButton = (
    label: string,
    icon: ReactNode,
    action?: ResponsiveAction,
    disclosure = false
  ) => (
    <IconButton
      type="button"
      aria-label={label}
      variant="ghost"
      size="2xs"
      {...appearance?.iconButton}
      aria-pressed={action?.pressed}
      disabled={action?.disabled}
      boxSize={`${buttonSize}px`}
      minW={`${buttonSize}px`}
      flexShrink={0}
      position="relative"
      {...(disclosure && {
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1px',
      })}
      onClick={action?.onSelect}
    >
      {icon}
      {(disclosure ||
        (action?.pressed && action.showPressedIndicator !== false)) && (
        <Icon
          as={disclosure ? LuChevronDown : LuCheck}
          aria-hidden="true"
          data-action-group-chevron={disclosure ? '' : undefined}
          data-action-checked={action?.pressed ? '' : undefined}
          position={disclosure ? undefined : 'absolute'}
          insetInlineEnd={disclosure ? undefined : '0'}
          bottom={disclosure ? undefined : '0'}
          style={
            disclosure ? { width: 7, height: 7 } : { width: 10, height: 10 }
          }
          flexShrink={0}
          pointerEvents="none"
        />
      )}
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
      justify={align === 'start' ? 'flex-start' : 'flex-end'}
      gap={`${gap}px`}
    >
      {leadingButton && (
        <Flex boxSize={`${buttonSize}px`} flexShrink={0}>
          {leadingButton}
        </Flex>
      )}
      {visibleEntries.map((entry) =>
        'actions' in entry ? (
          <ActionPopover
            key={entry.id}
            label={entry.label}
            open={openPopover === `group:${entry.id}`}
            onOpenChange={(open) => changePopover(`group:${entry.id}`, open)}
            trigger={iconButton(
              entry.label,
              entry.icon,
              undefined,
              appearance?.showGroupChevrons
            )}
            tooltipPlacement={appearance?.tooltipPlacement}
            showArrow={appearance?.showPopoverArrow}
          >
            {(close) =>
              entry.renderMenu ? (
                entry.renderMenu(close)
              ) : (
                <ActionMenuEntries
                  entries={entry.actions}
                  close={close}
                  appearance={appearance}
                />
              )
            }
          </ActionPopover>
        ) : (
          <Tooltip
            key={entry.id}
            content={entry.hint ?? entry.label}
            placement={appearance?.tooltipPlacement}
            showArrow={!appearance?.tooltipPlacement}
          >
            {iconButton(entry.label, entry.icon, entry)}
          </Tooltip>
        )
      )}
      {hasOverflow && (
        <ActionPopover
          label={overflowLabel}
          open={openPopover === 'overflow'}
          onOpenChange={(open) => changePopover('overflow', open)}
          trigger={iconButton(
            overflowLabel,
            <EllipsisVerticalIcon aria-hidden="true" />
          )}
          tooltipPlacement={appearance?.tooltipPlacement}
          showArrow={appearance?.showPopoverArrow}
        >
          {(close) => (
            <ActionMenuEntries
              entries={actions.slice(visibleCount)}
              close={close}
              appearance={appearance}
            />
          )}
        </ActionPopover>
      )}
    </Flex>
  );
}
