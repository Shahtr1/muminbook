import { Box } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { ReactNode, RefObject } from 'react';
import type { useDocumentLineGuides } from './hooks/useDocumentLineGuides';
import { useDocumentTypography } from './hooks/useDocumentTypography';
import { documentTextColors } from '@muminbook/core';

type LineGuides = ReturnType<typeof useDocumentLineGuides>;

function numberSize(size: number) {
  return Math.max(10, size * 0.8);
}

export function DocumentCanvas({
  canvas,
  rows,
  activeLine,
  shading,
  textScale = 100,
  children,
}: {
  rows: LineGuides['rows'];
  activeLine?: number;
  canvas: RefObject<HTMLDivElement | null>;
  shading: boolean;
  textScale?: number;
  children: ReactNode;
}) {
  const { border, surface, text, brand, overlay } = useSemanticColors();
  const typography = useDocumentTypography();
  const gutterWidth = Math.ceil(
    Math.max(10, ...rows.map((row) => numberSize(row.fontSize))) *
      String(Math.max(1, rows.length)).length *
      0.65 +
      16
  );
  return (
    <Box
      ref={canvas}
      data-document-canvas=""
      position="relative"
      minH="full"
      display="flex"
      flexDirection="column"
      color={text.primary}
      css={{
        '--document-text-scale': textScale / 100,
        '--document-gutter': `max(3rem, ${gutterWidth}px)`,
        ...Object.fromEntries(
          documentTextColors.map(({ value, light }) => [
            `--document-color-${value}`,
            light,
          ])
        ),
        _dark: Object.fromEntries(
          documentTextColors.map(({ value, dark }) => [
            `--document-color-${value}`,
            dark,
          ])
        ),
        '& > div[data-document-content]': {
          flex: '1',
          minWidth: '0',
          display: 'flex',
          flexDirection: 'column',
        },
        '& .tiptap': {
          flex: '1',
          width: '100%',
          position: 'relative',
          paddingBlock: '3',
          paddingLeft: 'calc(var(--document-gutter) + 12px)',
          paddingRight: '3',
          outline: 'none',
          cursor: 'text',
          overflowWrap: 'anywhere',
          whiteSpace: 'pre-wrap',
          fontSize: 'calc(1rem * var(--document-text-scale))',
          lineHeight: '1.65',
          caretColor: brand.primary,
        },
        '& .tiptap:focus, & .tiptap:focus-visible': {
          outline: 'none',
          boxShadow: 'none',
        },
        ...typography,
        ...(textScale !== 100 && {
          '& .tiptap [style*="--document-mark-font-size"]': {
            fontSize:
              'calc(var(--document-mark-font-size) * var(--document-text-scale)) !important',
          },
        }),
      }}
    >
      <Box
        aria-hidden="true"
        data-document-line-guides=""
        position="absolute"
        inset="0"
        pointerEvents="none"
      >
        <Box
          position="absolute"
          insetBlock="0"
          left="0"
          w="var(--document-gutter)"
          bg={surface.base}
          borderRightWidth="1px"
          borderColor={border.default}
        />
        {rows.map((row, index) => (
          <Box
            key={index}
            position="absolute"
            top={`${row.top}px`}
            h={`${row.height}px`}
            insetInline="0"
          >
            {shading && index % 2 === 1 && (
              <Box
                data-document-row-shade=""
                position="absolute"
                left="var(--document-gutter)"
                right="0"
                h="full"
                bg={overlay.subtle}
                opacity={0.22}
              />
            )}
            <Box
              data-document-line-number=""
              data-active={activeLine === index + 1 ? '' : undefined}
              position="absolute"
              left="0"
              w="var(--document-gutter)"
              textAlign="end"
              pr="2"
              dir="ltr"
              color={activeLine === index + 1 ? text.primary : text.secondary}
              fontFamily="mono"
              fontSize={`${numberSize(row.fontSize)}px`}
              lineHeight={`${row.numberHeight}px`}
              whiteSpace="nowrap"
              overflowWrap="normal"
            >
              {index + 1}
            </Box>
          </Box>
        ))}
      </Box>
      {children}
    </Box>
  );
}
