import {
  Box,
  chakra,
  Flex,
  Icon,
  Kbd,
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
    <Tooltip
      content={label}
      variant="inverted"
      positioning={{ placement: tooltipPlacement }}
    >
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
  renderPosition,
  textScale,
  onTextScaleChange,
  orientation = 'vertical',
  readOnly = orientation === 'horizontal',
  background,
  leadingActions,
  compactButtons = false,
}: {
  onToolSelect?: (id: string) => void;
  activeTool?: 'text-select' | 'comment' | 'highlight';
  passageStore?: ReadingPassageStore;
  renderPosition?: (passage: QuranPassage) => ReactNode;
  textScale?: number;
  onTextScaleChange?: (change: number) => void;
  orientation?: 'vertical' | 'horizontal';
  readOnly?: boolean;
  background?: string;
  leadingActions?: {
    label: string;
    content: ReactNode;
    onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  }[];
  compactButtons?: boolean;
}) => {
  const { border, surface, icon } = useSemanticColors();
  const rail = useContext(WindowAppearanceContext)?.readerRail;

  const horizontal = orientation === 'horizontal';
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
  }[] = (
    readOnly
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
    >
      <Flex
        h="100%"
        maxW="100%"
        align="center"
        flexDir={horizontal ? 'row' : 'column'}
        css={[
          rail?.surface ?? { w: '28px', bg: bgColor, gap: 2, py: 2 },
          readOnly && { w: 'auto', gap: 0, p: 0, borderWidth: 0 },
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
            variant="inverted"
            positioning={{
              placement: horizontal ? 'bottom' : 'left',
            }}
          >
            <chakra.button
              type="button"
              aria-label={item.label}
              aria-keyshortcuts={item.shortcut}
              aria-pressed={item.id ? activeTool === item.id : undefined}
              disabled={item.disabled}
              _hover={{ bg: iconHoverGray }}
              _disabled={{ opacity: 0.45 }}
              display={item.id ? 'flex' : 'grid'}
              flexDirection={item.id ? 'column' : undefined}
              placeItems="center"
              color={item.id === activeTool ? icon.active : iconColor}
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
              ]}
              onClick={item.onClick}
            >
              {item.content}
              {item.shortcut && (
                <Kbd
                  bg="transparent"
                  border="none"
                  boxShadow="none"
                  color={item.id === activeTool ? icon.active : iconColor}
                  fontSize="8px"
                  lineHeight="1"
                  p="0"
                  minW="0"
                >
                  {item.shortcut === 'Shift+H' ? '⇧H' : item.shortcut}
                </Kbd>
              )}
            </chakra.button>
          </Tooltip>
        ))}
        {passageStore && (
          <Box
            display={readOnly ? 'grid' : 'contents'}
            placeItems="center"
            minW={readOnly ? readOnlyControlWidth : undefined}
            px={readOnly ? 1 : undefined}
          >
            <ReadingPositionIndicator
              passageStore={passageStore}
              color={iconColor}
              orientation={orientation}
              renderPosition={renderPosition}
            />
          </Box>
        )}
      </Flex>
    </Box>
  );
};
