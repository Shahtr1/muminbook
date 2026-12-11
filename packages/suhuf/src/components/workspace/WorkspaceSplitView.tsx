import type { SuhufPanel } from '../../types';
import { Box } from '@chakra-ui/react';
import { lazy, Suspense, useCallback, useMemo } from 'react';
import Split from 'react-split';

import { useHandleSplitPanelSizes } from '../../hooks/useHandleSplitPanelSizes';
import { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import { WelcomePanel } from '../panels/WelcomePanel';
import { Loader } from '@muminbook/web/ui/Loader';
import { useSafeBreakpointValue } from '@muminbook/web/ui/hooks/useSafeBreakpointValue';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { PanelHeader } from '../panels/PanelHeader';
import { ReadingSidebarPanel } from '../sidebar/ReadingSidebarPanel';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';

const EditorViewPanel = lazy(() =>
  import('../panels/EditorViewPanel').then(({ EditorViewPanel }) => ({
    default: EditorViewPanel,
  }))
);

export const WorkspaceSplitView = () => {
  const { layout, panels, surahs, updatePanels } = useSuhufWorkspaceContext();

  const isSmallScreen =
    useSafeBreakpointValue({ base: true, sm: false }) || false;

  const isSecondPanelOpen = layout?.isSplit;
  const splitVertically = isSecondPanelOpen && isSmallScreen;

  const { sizes, handleResize } = useHandleSplitPanelSizes({
    isSecondPanelOpen,
  });

  /**
   * Derive active index directly from panels
   * (removes need for local state + sync effect)
   */
  const activePanelIndex = useMemo(() => {
    return panels.findIndex((p) => p.active);
  }, [panels]);

  const handlePanelClick = useCallback(
    (index) => {
      if (index === activePanelIndex) return;

      updatePanels(
        panels.map((panel, i) => {
          const shouldBeActive = i === index;

          // Avoid recreating object if nothing changed
          if (panel.active === shouldBeActive) {
            return panel;
          }

          return { ...panel, active: shouldBeActive };
        })
      );
    },
    [activePanelIndex, panels, updatePanels]
  );

  /**
   * Panel renderer
   */
  const renderPanel = useCallback(
    (panel: SuhufPanel, index: number) => {
      const direction = index === 0 ? 'left' : 'right';
      const isActive = index === activePanelIndex;

      const showHeader = panel?.fileType === 'reading' && panel?.source;

      let content;

      switch (panel?.fileType) {
        case 'reading':
          content = (
            <ReadingViewPanel
              source={panel.source}
              division={panel.division}
              surahs={surahs}
              sidebar={<ReadingSidebarPanel panel={panel} />}
              scrollbarClassName={suhufScrollbarClassName}
            />
          );
          break;

        case 'user':
          content = (
            <Suspense fallback={<Loader />}>
              <EditorViewPanel />
            </Suspense>
          );
          break;

        default:
          content = <WelcomePanel />;
      }

      return (
        <Box
          key={`panel-${index}`}
          h="100%"
          w="100%"
          onClick={() => handlePanelClick(index)}
          borderTop="2px solid"
          borderTopColor={isActive ? 'brand.500' : 'transparent'}
          display="flex"
          flexDirection="column"
        >
          {showHeader && <PanelHeader id={showHeader} direction={direction} />}
          {content}
        </Box>
      );
    },
    [activePanelIndex, handlePanelClick, surahs]
  );

  /**
   * Memoized panel elements
   */
  const panelElements = useMemo(() => {
    if (!panels.length) return [];

    const elements = [renderPanel(panels[0], 0)];

    if (isSecondPanelOpen && panels.length > 1) {
      elements.push(renderPanel(panels[1], 1));
    }

    return elements;
  }, [panels, isSecondPanelOpen, renderPanel]);

  /**
   * Guard split readiness
   */
  const isSplitReady =
    !isSecondPanelOpen ||
    (sizes.length === 2 && sizes.every((s) => typeof s === 'number'));

  if (!isSplitReady) return <Loader />;

  return (
    <Split
      key={`${splitVertically ? 'vertical' : 'horizontal'}-${
        isSecondPanelOpen ? '2' : '1'
      }`}
      direction={splitVertically ? 'vertical' : 'horizontal'}
      sizes={splitVertically ? [50, 50] : isSecondPanelOpen ? sizes : [100]}
      minSize={splitVertically ? 0 : 200}
      gutterSize={splitVertically ? 0 : 3}
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        flexDirection: splitVertically ? 'column' : undefined,
      }}
      onDragEnd={splitVertically ? undefined : handleResize}
    >
      {panelElements}
    </Split>
  );
};
