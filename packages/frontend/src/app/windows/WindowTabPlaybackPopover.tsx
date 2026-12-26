import { Box, chakra, Popover, Portal, Stack, Text } from '@chakra-ui/react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { PlaybackTransport } from '@muminbook/web/ui/PlaybackControls';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import system from '@muminbook/web/ui/theme/system';
import { windowTabActionStyles } from '@muminbook/web/ui/theme/WindowTabAppearance';
import { LuChevronUp } from './icons/WindowPlaybackIcons';
import type { WindowTabAppearance, WindowTabPlaybackState } from './types';

export interface WindowTabPlaybackAnchor {
  open?: boolean;
  trigger?: ReactNode;
  onPointerEnter?: (event: PointerEvent) => void;
  onPointerLeave?: (event: PointerEvent) => void;
  onActivate?: (fromPointer: boolean) => void;
}

export type WindowTabPlaybackMode = 'hover' | 'manual';

export function WindowTabPlaybackPopover({
  accent,
  appearance,
  disabled,
  activeWindowId,
  mode,
  onChange,
  playback,
  renderTab,
  title,
}: {
  accent: string;
  appearance?: WindowTabAppearance;
  disabled: boolean;
  activeWindowId?: string;
  mode?: WindowTabPlaybackMode;
  onChange: (mode?: WindowTabPlaybackMode) => void;
  playback?: WindowTabPlaybackState;
  renderTab: (anchor?: WindowTabPlaybackAnchor) => ReactElement;
  title: string;
}) {
  const { icon, surface, text, border } = useSemanticColors();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const suppressHover = useRef(false);
  const open = !disabled && Boolean(playback && mode);
  const accentColor = system.token.var(`colors.${accent}`, accent);
  const clearTimer = () => clearTimeout(timer.current);

  useEffect(() => () => clearTimeout(timer.current), []);
  useLayoutEffect(() => {
    clearTimeout(timer.current);
  }, [activeWindowId]);

  useEffect(() => {
    if (disabled) clearTimeout(timer.current);
    if (!open && mode) {
      clearTimeout(timer.current);
      onChange();
    }
  }, [disabled, mode, onChange, open]);

  function enterTab(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    clearTimer();
    if (playback && !disabled && !mode && !suppressHover.current)
      timer.current = setTimeout(() => onChange('hover'), 180);
  }

  function leave(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    suppressHover.current = false;
    clearTimer();
    if (mode === 'hover') timer.current = setTimeout(() => onChange(), 220);
  }

  return (
    <Popover.Root
      open={open}
      autoFocus={mode === 'manual'}
      onOpenChange={({ open }) => {
        clearTimer();
        onChange(open ? 'manual' : undefined);
      }}
      positioning={{
        placement: 'top',
        gutter: 9,
        strategy: 'fixed',
        hideWhenDetached: true,
      }}
      lazyMount
      unmountOnExit
    >
      <Popover.Anchor asChild>
        {renderTab({
          open,
          onPointerEnter: enterTab,
          onPointerLeave: leave,
          onActivate: (fromPointer) => {
            if (fromPointer) suppressHover.current = true;
            clearTimer();
          },
          trigger: playback && !disabled && (
            <Popover.Trigger asChild>
              <chakra.button
                type="button"
                aria-label={`Playback controls for ${title}`}
                css={{
                  ...windowTabActionStyles,
                  color: icon.default,
                  _hover: { bg: icon.hover },
                  '&[aria-expanded="true"] svg': {
                    transform: 'rotate(180deg)',
                  },
                }}
              >
                <LuChevronUp size={16} aria-hidden="true" />
              </chakra.button>
            </Popover.Trigger>
          ),
        })}
      </Popover.Anchor>
      {playback && (
        <Portal>
          <Popover.Positioner>
            <XPopoverContent
              showArrow
              w="250px"
              maxW="min(calc(100vw - 20px), var(--available-width, 100vw))"
              onPointerEnter={clearTimer}
              onPointerLeave={leave}
              css={appearance?.playbackPopover}
            >
              <Stack gap="2" p="3" color={text.primary}>
                <Box minW="0">
                  <Popover.Title fontSize="sm" truncate>
                    {playback.title}
                  </Popover.Title>
                  {playback.detail && (
                    <Text fontSize="xs" color={text.secondary} truncate>
                      {playback.detail}
                    </Text>
                  )}
                </Box>
                <Box
                  css={{
                    '--playback-accent': `color-mix(in srgb, ${accentColor} 18%, ${system.token.var(`colors.${surface.content}`, surface.content)})`,
                    '--playback-primary-text': accentColor,
                    '--playback-focus': accentColor,
                    '--playback-hover': system.token.var(
                      `colors.${icon.hover}`,
                      icon.hover
                    ),
                    '--playback-secondary-text': system.token.var(
                      `colors.${text.secondary}`,
                      text.secondary
                    ),
                    '& .playback-transport': { justifyContent: 'center' },
                    '--playback-seek-accent': accentColor,
                    '& .playback-primary': {
                      borderWidth: '1px',
                      borderColor: border.default,
                    },
                  }}
                >
                  <PlaybackTransport {...playback} />
                  {playback.seekControl}
                </Box>
              </Stack>
            </XPopoverContent>
          </Popover.Positioner>
        </Portal>
      )}
    </Popover.Root>
  );
}
