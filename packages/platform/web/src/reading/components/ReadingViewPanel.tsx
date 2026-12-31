import { Box, Flex } from '@chakra-ui/react';
import { READING_TEXT_SCALE } from '@muminbook/core';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useSemanticColors } from '../../ui/theme/hooks/useSemanticColors';
import type { AyahContent } from '../types';
import { getReadingPanelParams } from '../api/readingPagesOptions';
import {
  ReadingToolSidebar,
  horizontalReadingToolbarOverlay,
} from './ReadingToolSidebar';
import { ReadingViewContent } from './reading-view/ReadingViewContent';
import type { ReadingViewPanelProps } from './reading-view/readingViewTypes';

export function ReadingViewPanel(props: ReadingViewPanelProps) {
  const {
    source,
    sidebar,
    showToolbars = true,
    toolbarOrientation = 'vertical',
    toolbarBackground,
    renderReadingTools,
    activeTool,
    onToolSelect,
    passageStore,
    textScale = READING_TEXT_SCALE.default,
    onTextScaleChange,
    renderPosition,
    renderTranslationFooter,
    renderTranslationAside,
    bookmarkAction,
  } = props;
  const { surface } = useSemanticColors();
  // The keyed loader owns page data. The footer sits below the entire reader row.
  const [footerSlot, setFooterSlot] = useState<HTMLDivElement | null>(null);
  const [asideSlot, setAsideSlot] = useState<HTMLDivElement | null>(null);
  const [toolbarSlot, setToolbarSlot] = useState<HTMLDivElement | null>(null);

  const horizontalToolbar = toolbarOrientation === 'horizontal';
  const readingParams = getReadingPanelParams(
    source,
    props.division,
    props.quranStructure
  );
  const readingTools =
    showToolbars &&
    (renderReadingTools ? (
      renderReadingTools()
    ) : (
      <ReadingToolSidebar
        activeTool={activeTool}
        onToolSelect={(tool) =>
          onToolSelect?.(tool as 'text-select' | 'comment' | 'highlight')
        }
        orientation={toolbarOrientation}
        background={toolbarBackground}
        passageStore={
          horizontalToolbar ||
          readingParams?.category === 'quran' ||
          renderPosition
            ? passageStore
            : undefined
        }
        renderPosition={renderPosition}
        textScale={textScale}
        onTextScaleChange={onTextScaleChange}
        bookmarkAction={bookmarkAction}
      />
    ));

  function renderPageExtras(items: AyahContent[], isTranslation: boolean) {
    return (
      <>
        {toolbarSlot &&
          items.length > 0 &&
          createPortal(readingTools, toolbarSlot)}
        {isTranslation &&
          renderTranslationFooter &&
          footerSlot &&
          createPortal(renderTranslationFooter(items), footerSlot)}
        {isTranslation &&
          renderTranslationAside &&
          asideSlot &&
          createPortal(renderTranslationAside(items), asideSlot)}
      </>
    );
  }

  const content = (
    <ReadingViewContent
      {...props}
      readingParams={readingParams}
      horizontalToolbar={horizontalToolbar}
      hasTranslationExtras={Boolean(
        renderTranslationFooter || renderTranslationAside
      )}
      renderPageExtras={renderPageExtras}
    />
  );

  return (
    <Flex
      flex={1}
      minH={0}
      minW={0}
      position="relative"
      overflow="hidden"
      bgColor={surface.content}
      w="100%"
      direction="column"
    >
      <Flex flex={1} minH={0} minW={0}>
        {sidebar && (
          <Box
            display={showToolbars && !horizontalToolbar ? 'contents' : 'none'}
          >
            {sidebar}
          </Box>
        )}
        {horizontalToolbar ? (
          <Flex position="relative" flex="1" minH={0} minW={0}>
            {content}
            {showToolbars && (
              <Box ref={setToolbarSlot} css={horizontalReadingToolbarOverlay} />
            )}
          </Flex>
        ) : (
          content
        )}

        {!horizontalToolbar && readingTools}
        {renderTranslationAside && (
          <Flex ref={setAsideSlot} flexShrink={0} minH={0} />
        )}
      </Flex>
      {renderTranslationFooter && <Box ref={setFooterSlot} flexShrink={0} />}
    </Flex>
  );
}
