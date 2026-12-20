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
import { useContext, useSyncExternalStore, type ReactNode } from 'react';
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
  passageStore,
  renderPosition,
  textScale,
  onTextScaleChange,
  orientation = 'vertical',
}: {
  onToolSelect?: (id: string) => void;
  passageStore?: ReadingPassageStore;
  renderPosition?: (passage: QuranPassage) => ReactNode;
  textScale?: number;
  onTextScaleChange?: (change: number) => void;
  orientation?: 'vertical' | 'horizontal';
}) => {
  const { border, surface, icon } = useSemanticColors();
  const rail = useContext(WindowAppearanceContext)?.readerRail;

  const horizontal = orientation === 'horizontal';
  const horizontalControlWidth = { base: '44px', md: '28px' };
  const bgColor = surface.base;
  const iconColor = icon.default;
  const iconHoverGray = icon.hover;

  const tools: {
    label: string;
    content: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
  }[] = (
    horizontal
      ? []
      : [
          {
            label: 'Select text',
            id: 'text-select',
            icon: FaArrowPointer,
          },
          {
            label: 'Add a comment',
            id: 'comment',
            icon: FaComment,
          },
          {
            label: 'Highlight text',
            id: 'highlight',
            icon: FaHighlighter,
          },
        ]
  ).map(({ label, id, icon: ToolIcon }) => ({
    label,
    content: (
      <Icon boxSize={3} asChild>
        <ToolIcon />
      </Icon>
    ),
    onClick: () => onToolSelect?.(id),
  }));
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
      aria-label={horizontal ? 'Connection reading tools' : 'Reading tools'}
      h="fit-content"
      maxH={rail ? { mdDown: 'calc(100% - 6px)' } : undefined}
      overflowY={rail ? { mdDown: 'auto' } : undefined}
      flexShrink={0}
      maxW={horizontal ? '100%' : '25%'}
      minW={0}
      borderRadius="sm"
      borderWidth={rail ? 0 : '1px'}
      borderColor={border.default}
      m={horizontal ? 0 : '3px'}
    >
      <Flex
        h="100%"
        maxW="100%"
        align="center"
        flexDir={horizontal ? 'row' : 'column'}
        css={[
          rail?.surface ?? { w: '28px', bg: bgColor, gap: 2, py: 2 },
          horizontal && { w: 'auto', gap: 1, px: 2, py: 0 },
        ]}
      >
        {tools.map((item) => (
          <Tooltip
            key={item.label}
            content={item.label}
            variant="inverted"
            positioning={{
              placement: horizontal ? 'bottom' : 'left',
            }}
          >
            <chakra.button
              type="button"
              aria-label={item.label}
              disabled={item.disabled}
              _hover={{ bg: iconHoverGray }}
              _disabled={{ opacity: 0.45 }}
              display="grid"
              placeItems="center"
              color={iconColor}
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
                horizontal && {
                  w: horizontalControlWidth,
                  h: horizontalControlWidth,
                  minH: horizontalControlWidth,
                },
                horizontal && rail?.horizontalButton,
              ]}
              onClick={item.onClick}
            >
              {item.content}
            </chakra.button>
          </Tooltip>
        ))}
        {passageStore && (
          <Box
            display={horizontal ? 'grid' : 'contents'}
            placeItems="center"
            minW={horizontal ? horizontalControlWidth : undefined}
            px={horizontal ? 1 : undefined}
          >
            <ReadingPositionIndicator
              passageStore={passageStore}
              color={iconColor}
              orientation={orientation}
              renderPosition={horizontal ? undefined : renderPosition}
            />
          </Box>
        )}
      </Flex>
    </Box>
  );
};
