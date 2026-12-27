import { Box, chakra, Flex, Input, Spinner } from '@chakra-ui/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useColorModeValue } from '@muminbook/web/ui/theme/ColorMode';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { WindowTabAction } from './WindowTabAction';
import { WindowTabAudioIndicator } from './WindowTabAudioIndicator';
import {
  WindowTabPlaybackPopover,
  type WindowTabPlaybackAnchor,
  type WindowTabPlaybackMode,
} from './WindowTabPlaybackPopover';
import type { WindowTab, WindowTabBarProps } from './types';

export const WindowTabBar = ({
  tabs,
  endActions,
  closeConfirmationOpen = false,
  styles,
  activeWindowId,
  tabAppearance: appearance,
  accent: accentColors,
  onOpen,
  onClose,
  label = 'Open windows',
}: WindowTabBarProps & { label?: string }) => {
  const { border, brand, icon, surface, text, isWin } = useSemanticColors();
  const theme = useColorModeValue('light', 'dark');
  const accent = accentColors?.[theme] ?? brand.primary;
  const audioPaint =
    appearance?.audioIndicator?.[theme] ??
    (theme === 'light'
      ? 'linear-gradient(90deg, var(--chakra-colors-brand-700), var(--chakra-colors-brand-500), var(--chakra-colors-brand-700))'
      : 'linear-gradient(90deg, var(--chakra-colors-brand-500), var(--chakra-colors-brand-200), var(--chakra-colors-brand-400))');
  const inputAppearance = useWindowInputAppearance();
  const activeTabRef = useRef<HTMLDivElement>(null);
  const activeTabIndex = tabs.findIndex((tab) => tab.id === activeWindowId);
  const [editing, setEditing] = useState<{ id: string; title: string } | null>(
    null
  );
  const [playbackPanel, setPlaybackPanel] = useState<{
    id: string;
    mode: WindowTabPlaybackMode;
  }>();

  useLayoutEffect(() => {
    activeTabRef.current?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
  }, [activeWindowId, activeTabIndex]);

  const saveTitle = (tab: WindowTab) => {
    const title = editing?.title.trim();
    if (title && title !== tab.title) tab.rename?.(title);
    setEditing(null);
  };

  if (!tabs.length) return null;

  const tabList = (
    <Flex
      as="nav"
      className="window-tabs"
      data-audio-playing={tabs.some((tab) => tab.audioPlaying) ? '' : undefined}
      aria-label={label}
      h="100%"
      flex="1"
      minW={0}
      overflowX="auto"
      overflowY="hidden"
      css={[
        {
          alignItems: 'center',
          px: 3,
          scrollPaddingInline: 3,
          gap: { base: 2.5, md: 2 },
          scrollbarWidth: 'thin',
          '&::-webkit-scrollbar': { height: '3px' },
          '&::-webkit-scrollbar-thumb': {
            background: 'colors.gray.500',
            borderRadius: '4px',
          },
        },
        styles,
      ]}
    >
      {tabs.map((tab, index) => {
        const { id, identity } = tab;
        const AppIcon = identity.tabIcon ?? identity.icon;
        const title = tab.title?.trim() || identity.name;
        const isActive = index === activeTabIndex;
        const busy = Boolean(tab.pending);
        const isEditing = !busy && editing?.id === id;
        const showClose = !isActive || appearance?.showDeleteOnActiveTab;

        const renderTab = (playback?: WindowTabPlaybackAnchor) => (
          <Flex
            key={id}
            ref={isActive ? activeTabRef : undefined}
            data-window-tab=""
            data-window-pending={tab.pending}
            data-window-playback-open={playback?.open ? '' : undefined}
            onPointerEnter={playback?.onPointerEnter}
            onPointerLeave={playback?.onPointerLeave}
            aria-busy={busy || undefined}
            data-active={isActive ? '' : undefined}
            css={[
              {
                alignItems: 'center',
                bg: isActive
                  ? surface.content
                  : isWin
                    ? surface.base
                    : surface.page,
                borderWidth: '1px',
                borderTopWidth: '2px',
                borderColor: isActive ? border.default : border.subtle,
                borderTopColor: isActive ? accent : border.subtle,
                borderRadius: 'md',
                h: { base: '40px', md: '38px' },
                w: { base: 'min(240px, 75%)', md: '244px' },
                pe: isEditing || tab.rename || showClose ? 1 : 0,
              },
              appearance?.styles,
              isActive ? appearance?.activeStyles : undefined,
            ]}
            flexShrink={0}
            position={tab.audioPlaying ? 'relative' : undefined}
            overflow={tab.audioPlaying ? 'visible' : 'hidden'}
            style={
              tab.audioPlaying
                ? ({
                    '--window-tab-audio-paint': audioPaint,
                  } as React.CSSProperties)
                : undefined
            }
          >
            {tab.audioPlaying && <WindowTabAudioIndicator />}
            {isEditing ? (
              <Flex
                align="center"
                w="full"
                h="full"
                ps={2}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget))
                    setEditing(null);
                }}
              >
                <Input
                  data-window-tab-input=""
                  aria-label="Window title"
                  size="xs"
                  h="30px"
                  px={2}
                  flex="1"
                  minW={0}
                  {...inputAppearance}
                  value={editing.title}
                  onChange={(event) =>
                    setEditing({ id, title: event.target.value })
                  }
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') saveTitle(tab);
                    if (event.key === 'Escape') setEditing(null);
                  }}
                  autoFocus
                />
                <WindowTabAction
                  action="save"
                  appearance={appearance?.actions?.save}
                  tooltipStyles={appearance?.tooltipStyles}
                  windowTitle={title}
                  color={accent}
                  hoverBackground={icon.hover}
                  onClick={() => saveTitle(tab)}
                />
                <WindowTabAction
                  action="cancel"
                  appearance={appearance?.actions?.cancel}
                  tooltipStyles={appearance?.tooltipStyles}
                  windowTitle={title}
                  color={text.primary}
                  hoverBackground={icon.hover}
                  onClick={() => setEditing(null)}
                />
              </Flex>
            ) : (
              <>
                <Tooltip
                  content={title}
                  contentStyles={appearance?.tooltipStyles}
                  disabled={playback?.open}
                >
                  <chakra.button
                    data-window-tab-open=""
                    type="button"
                    disabled={busy}
                    aria-current={isActive ? 'page' : undefined}
                    aria-description={
                      tab.audioPlaying
                        ? `${identity.name}. Audio playing`
                        : identity.name
                    }
                    cursor="pointer"
                    flex="1"
                    minW={0}
                    h="full"
                    px={2}
                    py={0}
                    display="flex"
                    alignItems="center"
                    gap={2}
                    borderRadius="sm"
                    textAlign="start"
                    focusVisibleRing="inside"
                    fontSize="sm"
                    fontWeight={isActive ? 'semibold' : 'medium'}
                    color={text.primary}
                    _hover={{ bg: icon.hover }}
                    _disabled={{ cursor: 'default' }}
                    onClick={(event) => {
                      playback?.onActivate?.(event.detail > 0);
                      setPlaybackPanel(undefined);
                      onOpen(tab);
                    }}
                  >
                    <Flex
                      data-window-tab-icon=""
                      aria-hidden="true"
                      align="center"
                      justify="center"
                      boxSize="24px"
                      flexShrink={0}
                      css={[{ color: brand.solid }, appearance?.iconStyles]}
                    >
                      {busy ? (
                        <Spinner
                          data-window-tab-loading=""
                          size="sm"
                          color={accent}
                          _motionReduce={{ animation: 'none' }}
                        />
                      ) : (
                        <AppIcon dimensions={appearance?.iconSize ?? '22px'} />
                      )}
                    </Flex>
                    <Box as="span" data-window-tab-title="" truncate>
                      {title}
                    </Box>
                  </chakra.button>
                </Tooltip>
                {playback?.trigger}
                {tab.rename && (
                  <WindowTabAction
                    action="rename"
                    disabled={busy}
                    appearance={appearance?.actions?.rename}
                    tooltipStyles={appearance?.tooltipStyles}
                    windowTitle={title}
                    color={icon.default}
                    hoverBackground={icon.hover}
                    hoverColor={text.primary}
                    onClick={() => setEditing({ id, title })}
                  />
                )}
                {showClose && (
                  <WindowTabAction
                    action="delete"
                    disabled={busy}
                    appearance={
                      tab.local
                        ? {
                            label: 'Close window',
                            ...appearance?.actions?.delete,
                          }
                        : appearance?.actions?.delete
                    }
                    tooltipStyles={appearance?.tooltipStyles}
                    windowTitle={title}
                    color={icon.default}
                    hoverBackground={icon.hover}
                    hoverColor={border.error}
                    onClick={() => onClose(tab.id)}
                  />
                )}
              </>
            )}
          </Flex>
        );
        if (!tab.audio) return renderTab();
        const { Source, sessionId } = tab.audio;
        return (
          <Source key={id} sessionId={sessionId}>
            {(playback) => (
              <WindowTabPlaybackPopover
                accent={accent}
                activeWindowId={activeWindowId}
                appearance={appearance}
                // Close the playback layer as the confirmation opens so the
                // dialog cannot be dismissed with the playback layer.
                disabled={busy || isEditing || closeConfirmationOpen}
                mode={playbackPanel?.id === id ? playbackPanel.mode : undefined}
                onChange={(mode) =>
                  setPlaybackPanel((current) =>
                    mode
                      ? { id, mode }
                      : current?.id === id
                        ? undefined
                        : current
                  )
                }
                playback={playback}
                renderTab={renderTab}
                title={title}
              />
            )}
          </Source>
        );
      })}
    </Flex>
  );
  return (
    <Flex h="100%" w="100%" minW={0}>
      {tabList}
      {endActions && (
        <Flex align="center" flexShrink={0}>
          {endActions}
        </Flex>
      )}
    </Flex>
  );
};
