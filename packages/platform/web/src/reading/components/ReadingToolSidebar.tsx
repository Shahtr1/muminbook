import {
  Box,
  chakra,
  Flex,
  Icon,
  type SystemStyleObject,
} from '@chakra-ui/react';

import { Tooltip } from '../../ui/tooltip';
import { FaComment, FaHighlighter } from 'react-icons/fa';
import { FaArrowPointer } from 'react-icons/fa6';
import {
  useContext,
  useSyncExternalStore,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { READING_TEXT_SCALE, type QuranPassage } from '@muminbook/core';
import { useSemanticColors } from '../../ui/theme/hooks/useSemanticColors';
import { WindowAppearanceContext } from '../../ui/theme/WindowAppearanceContext';
import type { ReadingPassageStore } from '../readingPassageStore';

export const horizontalReadingToolbarOverlay = {
  position: 'absolute',
  top: '2',
  insetInlineEnd: '2',
  zIndex: 1,
} satisfies SystemStyleObject;

export const readOnlyReadingControlWidth = { base: 44, md: 32 };

function ReadingPositionIndicator({
  passageStore,
  color,
  renderPosition,
  orientation,
}: {
  passageStore: ReadingPassageStore;
  color: string;
  renderPosition?: (passage: QuranPassage) => ReactNode;
  orientation: 'vertical' | 'horizontal';
}) {
  const passage = useSyncExternalStore(
    passageStore.subscribe,
    passageStore.getPassage
  );
  if (!passage) return null;
  if (renderPosition) return renderPosition(passage);
  return (
    <ReadingPassageNumber
      surah={passage.divisions.surah}
      ayah={passage.ayahNumber}
      color={color}
      tooltipPlacement={orientation === 'horizontal' ? 'bottom' : 'left'}
    />
  );
}

export function ReadingPassageNumber({
  surah,
  ayah,
  color,
  tooltipPlacement = 'left',
}: {
  surah: number;
  ayah: number;
  color: string;
  tooltipPlacement?: 'left' | 'bottom';
}) {
  const label = `Surah ${surah}, Ayah ${ayah}`;
  const rail = useContext(WindowAppearanceContext)?.readerRail;

  return (
    <Tooltip content={label} positioning={{ placement: tooltipPlacement }}>
      <chakra.span
        tabIndex={0}
        aria-label={label}
        color={color}
        textAlign="center"
        fontSize={rail?.passageNumberFontSize ?? '10px'}
        fontVariantNumeric="tabular-nums"
        lineHeight="1.2"
        py="1"
        dir="ltr"
      >
        {surah}:<wbr />
        {ayah}
      </chakra.span>
    </Tooltip>
  );
}

export const ReadingToolSidebar = ({
  onToolSelect,
  activeTool = 'text-select',
  passageStore,
  position,
  renderPosition,
  textScale,
  onTextScaleChange,
  orientation = 'vertical',
  readOnly = orientation === 'horizontal',
  showEditingTools = !readOnly,
  background,
  leadingActions,
  compactButtons = false,
  bookmarkAction,
}: {
  onToolSelect?: (id: string) => void;
  activeTool?: 'text-select' | 'comment' | 'highlight';
  passageStore?: ReadingPassageStore;
  position?: ReactNode;
  renderPosition?: (passage: QuranPassage) => ReactNode;
  textScale?: number;
  onTextScaleChange?: (change: number) => void;
  orientation?: 'vertical' | 'horizontal';
  readOnly?: boolean;
  showEditingTools?: boolean;
  background?: string;
  leadingActions?: {
    label: string;
    content: ReactNode;
    onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  }[];
  compactButtons?: boolean;
  bookmarkAction?: {
    saved: boolean;
    disabled?: boolean;
    content: ReactNode;
    onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  };
}) => {
  const { border, surface, icon } = useSemanticColors();
  const rail = useContext(WindowAppearanceContext)?.readerRail;

  const horizontal = orientation === 'horizontal';
  const compactVerticalTools = readOnly && compactButtons && !horizontal;
  const readOnlyControlWidth = {
    base: `${readOnlyReadingControlWidth.base}px`,
    md: `${readOnlyReadingControlWidth.md}px`,
  };
  const bgColor = surface.base;
  const iconColor = icon.default;
  const iconHoverGray = icon.hover;

  const tools: {
    label: string;
    content: ReactNode;
    onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
    disabled?: boolean;
    id?: string;
    shortcut?: string;
    pressed?: boolean;
  }[] = (
    !showEditingTools
      ? []
      : [
          {
            label: 'Select text',
            id: 'text-select',
            shortcut: 'V',
            icon: FaArrowPointer,
          },
          {
            label: 'Add a comment',
            id: 'comment',
            shortcut: 'S',
            icon: FaComment,
          },
          {
            label: 'Highlight text',
            id: 'highlight',
            shortcut: 'Shift+H',
            icon: FaHighlighter,
          },
        ]
  ).map(({ label, id, shortcut, icon: ToolIcon }) => ({
    label,
    id,
    shortcut,
    content: (
      <Icon boxSize={3} asChild>
        <ToolIcon />
      </Icon>
    ),
    onClick: () => onToolSelect?.(id),
  }));
  if (bookmarkAction && !readOnly) {
    tools.push({
      label: bookmarkAction.saved ? 'Remove bookmark' : 'Bookmark passage',
      shortcut: 'B',
      content: bookmarkAction.content,
      onClick: bookmarkAction.onClick,
      pressed: bookmarkAction.saved,
      disabled: bookmarkAction.disabled,
    });
  }
  if (leadingActions?.length) tools.unshift(...leadingActions);
  if (textScale !== undefined && onTextScaleChange) {
    tools.push(
      {
        label: 'Increase text size',
        content: 'A+',
        disabled: textScale >= READING_TEXT_SCALE.max,
        onClick: () => onTextScaleChange(READING_TEXT_SCALE.step),
      },
      {
        label: 'Decrease text size',
        content: 'A−',
        disabled: textScale <= READING_TEXT_SCALE.min,
        onClick: () => onTextScaleChange(-READING_TEXT_SCALE.step),
      }
    );
  }

  return (
    <Box
      as="nav"
      aria-label={readOnly ? 'Connection reading tools' : 'Reading tools'}
      h="fit-content"
      maxH={rail && !readOnly ? { mdDown: 'calc(100% - 6px)' } : undefined}
      overflowY={rail && !readOnly ? { mdDown: 'auto' } : undefined}
      flexShrink={0}
      maxW={readOnly ? '100%' : '25%'}
      minW={0}
      borderRadius="sm"
      borderWidth={rail ? 0 : '1px'}
      borderColor={border.default}
      m={readOnly ? 0 : '3px'}
      me={compactVerticalTools ? '1' : undefined}
      mb={compactVerticalTools ? '1' : undefined}
    >
      <Flex
        h="100%"
        maxW="100%"
        align="center"
        flexDir={horizontal ? 'row' : 'column'}
        css={[
          rail?.surface ?? { w: '28px', bg: bgColor, gap: 2, py: 2 },
          readOnly && { w: 'auto', gap: 0, p: 0, borderWidth: 0 },
          compactVerticalTools && { gap: '1', py: '1' },
          background
            ? {
                bg: background,
                borderWidth: '1px',
                borderColor: border.default,
                borderRadius: 'sm',
              }
            : undefined,
        ]}
      >
        {tools.map((item) => (
          <Tooltip
            key={item.label}
            content={
              item.shortcut ? `${item.label} (${item.shortcut})` : item.label
            }
            positioning={{
              placement: horizontal ? 'bottom' : 'left',
            }}
          >
            <chakra.button
              type="button"
              aria-label={item.label}
              aria-keyshortcuts={item.shortcut}
              aria-pressed={item.id ? activeTool === item.id : item.pressed}
              disabled={item.disabled}
              _hover={{ bg: iconHoverGray }}
              _disabled={{ opacity: 0.45 }}
              display="grid"
              placeItems="center"
              color={
                item.id === activeTool || item.pressed ? icon.active : iconColor
              }
              fontSize={rail?.labelFontSize ?? 'xs'}
              fontWeight="semibold"
              css={[
                rail?.button ?? {
                  w: '80%',
                  h: '20px',
                  borderRadius: 'sm',
                  focusVisibleRing: 'inside',
                  cursor: 'pointer',
                },
                readOnly &&
                  !compactButtons && {
                    w: readOnlyControlWidth,
                    h: readOnlyControlWidth,
                    minH: readOnlyControlWidth,
                  },
                readOnly && !compactButtons && rail?.horizontalButton,
                compactVerticalTools && { minW: { mdDown: '28px' } },
              ]}
              onClick={item.onClick}
            >
              {item.content}
            </chakra.button>
          </Tooltip>
        ))}
        {(passageStore || position) && (
          <Box
            display={readOnly ? 'grid' : 'contents'}
            placeItems="center"
            minW={readOnly ? readOnlyControlWidth : undefined}
            px={readOnly ? 1 : undefined}
          >
            {position ??
              (passageStore && (
                <ReadingPositionIndicator
                  passageStore={passageStore}
                  color={iconColor}
                  orientation={orientation}
                  renderPosition={renderPosition}
                />
              ))}
          </Box>
        )}
      </Flex>
    </Box>
  );
};
