import { Box, chakra, Flex, Icon } from '@chakra-ui/react';

import { Tooltip } from '../../ui/tooltip';
import { FaComment, FaHighlighter } from 'react-icons/fa';
import { FaArrowPointer } from 'react-icons/fa6';
import { useContext, useSyncExternalStore, type ReactNode } from 'react';
import { READING_TEXT_SCALE, type QuranPassage } from '@muminbook/core';
import { useSemanticColors } from '../../ui/theme/hooks/useSemanticColors';
import { WindowAppearanceContext } from '../../ui/theme/WindowAppearanceContext';
import type { ReadingPassageStore } from '../readingPassageStore';

function ReadingPositionIndicator({
  passageStore,
  color,
  renderPosition,
}: {
  passageStore: ReadingPassageStore;
  color: string;
  renderPosition?: (passage: QuranPassage) => ReactNode;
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
    />
  );
}

export function ReadingPassageNumber({
  surah,
  ayah,
  color,
}: {
  surah: number;
  ayah: number;
  color: string;
}) {
  const label = `Surah ${surah}, Ayah ${ayah}`;

  return (
    <Tooltip
      content={label}
      variant="inverted"
      positioning={{ placement: 'left' }}
    >
      <chakra.span
        tabIndex={0}
        aria-label={label}
        color={color}
        textAlign="center"
        fontSize="10px"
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
}: {
  onToolSelect?: (id: string) => void;
  passageStore?: ReadingPassageStore;
  renderPosition?: (passage: QuranPassage) => ReactNode;
  textScale?: number;
  onTextScaleChange?: (change: number) => void;
}) => {
  const { border, surface, icon } = useSemanticColors();
  const rail = useContext(WindowAppearanceContext)?.readerRail;

  const bgColor = surface.base;
  const iconColor = icon.default;
  const iconHoverGray = icon.hover;

  const tools: {
    label: string;
    content: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
  }[] = [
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
  ].map(({ label, id, icon: ToolIcon }) => ({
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
      aria-label="Reading tools"
      h="fit-content"
      maxH={rail ? { mdDown: 'calc(100% - 6px)' } : undefined}
      overflowY={rail ? { mdDown: 'auto' } : undefined}
      flexShrink={0}
      maxW="25%"
      minW={0}
      borderRadius="sm"
      borderWidth={rail ? 0 : '1px'}
      borderColor={border.default}
      m="3px"
    >
      <Flex
        h="100%"
        maxW="100%"
        align="center"
        flexDir="column"
        css={rail?.surface ?? { w: '28px', bg: bgColor, gap: 2, py: 2 }}
      >
        {tools.map((item) => (
          <Tooltip
            key={item.label}
            content={item.label}
            variant="inverted"
            positioning={{
              placement: 'left',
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
              fontSize="xs"
              fontWeight="semibold"
              css={
                rail?.button ?? {
                  w: '80%',
                  h: '20px',
                  borderRadius: 'sm',
                  focusVisibleRing: 'inside',
                  cursor: 'pointer',
                }
              }
              onClick={item.onClick}
            >
              {item.content}
            </chakra.button>
          </Tooltip>
        ))}
        {passageStore && (
          <ReadingPositionIndicator
            passageStore={passageStore}
            color={iconColor}
            renderPosition={renderPosition}
          />
        )}
      </Flex>
    </Box>
  );
};
