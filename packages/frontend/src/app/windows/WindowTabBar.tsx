import { Box, chakra, Flex, Input, Spinner, Text } from '@chakra-ui/react';
import { useEffect, useRef, useState } from 'react';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useColorModeValue } from '@muminbook/web/ui/theme/ColorMode';
import ConfirmationModal from '@muminbook/web/ui/modals/ConfirmationModal';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { WindowTabAction } from './WindowTabAction';
import type { WindowTab, WindowTabBarProps } from './types';

export const WindowTabBar = ({
  tabs,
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
  const inputAppearance = useWindowInputAppearance();
  const activeTabRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<{ id: string; title: string } | null>(
    null
  );
  const [pendingClose, setPendingClose] = useState<WindowTab | null>(null);

  useEffect(() => {
    if (!activeWindowId) return;
    activeTabRef.current?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    });
  }, [activeWindowId]);

  const saveTitle = (tab: WindowTab) => {
    const title = editing?.title.trim();
    if (title && title !== tab.title) tab.rename?.(title);
    setEditing(null);
  };

  if (!tabs.length) return null;

  return (
    <>
      <Flex
        as="nav"
        aria-label={label}
        h="100%"
        flexShrink={0}
        w="100%"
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
        {tabs.map((tab) => {
          const { id, identity } = tab;
          const AppIcon = identity.tabIcon ?? identity.icon;
          const title = tab.title?.trim() || identity.name;
          const isActive = id === activeWindowId;
          const busy = Boolean(tab.pending);
          const isEditing = !busy && editing?.id === id;

          return (
            <Flex
              key={id}
              ref={isActive ? activeTabRef : undefined}
              data-window-tab=""
              data-window-pending={tab.pending}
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
                  ...(isActive && {
                    position: 'sticky',
                    insetInline: 0,
                    zIndex: 1,
                  }),
                  borderRadius: 'md',
                  h: { base: '40px', md: '38px' },
                  w: { base: 'min(240px, 75%)', md: '244px' },
                  pe: 1,
                },
                appearance?.styles,
                isActive ? appearance?.activeStyles : undefined,
              ]}
              flexShrink={0}
              overflow="hidden"
            >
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
                  >
                    <chakra.button
                      data-window-tab-open=""
                      type="button"
                      disabled={busy}
                      aria-current={isActive ? 'page' : undefined}
                      aria-description={identity.name}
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
                      onClick={() => onOpen(tab)}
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
                          <AppIcon
                            dimensions={appearance?.iconSize ?? '22px'}
                          />
                        )}
                      </Flex>
                      <Box as="span" data-window-tab-title="" truncate>
                        {title}
                      </Box>
                    </chakra.button>
                  </Tooltip>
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
                  {(!isActive || appearance?.showDeleteOnActiveTab) && (
                    <WindowTabAction
                      action="delete"
                      disabled={busy}
                      appearance={appearance?.actions?.delete}
                      tooltipStyles={appearance?.tooltipStyles}
                      windowTitle={title}
                      color={icon.default}
                      hoverBackground={icon.hover}
                      hoverColor={border.error}
                      onClick={() =>
                        tab.local ? onClose(tab.id) : setPendingClose(tab)
                      }
                    />
                  )}
                </>
              )}
            </Flex>
          );
        })}
      </Flex>
      <ConfirmationModal
        isOpen={pendingClose !== null}
        onClose={() => setPendingClose(null)}
        title="Delete window?"
        yesLabel="Yes"
        noLabel="No"
        yesVariant="danger"
        contentStyles={appearance?.closeDialogStyles}
        onSave={() => {
          if (pendingClose) onClose(pendingClose.id);
          setPendingClose(null);
        }}
      >
        <Text>
          Delete {pendingClose?.title?.trim() || pendingClose?.identity.name}?
        </Text>
      </ConfirmationModal>
    </>
  );
};
