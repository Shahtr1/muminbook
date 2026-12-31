import { Flex } from '@chakra-ui/react';
import { type QuranDivisionColors } from '@muminbook/core';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { suhufActiveAccent } from '../../../suhufIdentity';
import type { SuhufPanel } from '../../../types';
import { useSuhufWorkspaceContext } from '../../../workspace/hooks/useSuhufWorkspaceContext';
import { getActivePaneTab } from '../../../workspace/workspaceTabs';
import { DocumentLinkDestination } from '../DocumentLinkDestination';
import { PaneTabs } from '../PaneTabs';
import { workspaceFrame } from '../workspaceAppearance';
import { BookLinkDestinationPane } from './BookLinkDestinationPane';
import { WorkspacePaneContent } from './WorkspacePaneContent';

export function WorkspacePane({
  panel,
  id,
  basis,
  divisionColors,
}: {
  panel: SuhufPanel;
  id?: string;
  basis?: string;
  divisionColors: QuranDivisionColors;
}) {
  const { focusPanel, sourceLink, finishSourceLink, panels } =
    useSuhufWorkspaceContext();
  const { surface } = useSemanticColors();
  const [pane, width] = useParentWidth();
  const canFocus = (event: {
    target: EventTarget;
    currentTarget: EventTarget;
  }) =>
    !sourceLink &&
    !panel.active &&
    event.target instanceof Element &&
    event.currentTarget instanceof Element &&
    event.currentTarget.contains(event.target) &&
    !event.target.closest('[data-pane-tab-control]');
  const isAction = (target: EventTarget) =>
    target instanceof Element &&
    Boolean(
      target.closest(
        'button, a[href], input, select, textarea, summary, [role="button"], [role="tab"], [role="menuitem"], [role="option"]'
      )
    );
  const focus = (event: {
    target: EventTarget;
    currentTarget: EventTarget;
  }) => {
    if (!canFocus(event) || isAction(event.target)) return;
    focusPanel(panel.direction);
  };
  function renderPaneContent() {
    if (!sourceLink || sourceLink.direction === panel.direction) {
      return (
        <PaneTabs panel={panel}>
          <WorkspacePaneContent
            key={panel.activeTabId}
            panel={panel}
            width={width}
            divisionColors={divisionColors}
          />
        </PaneTabs>
      );
    }

    if (sourceLink.kind === 'document') {
      const tabs = panels.flatMap((pane) => pane.tabs ?? []);
      const openDocuments = [getActivePaneTab(panel), ...tabs]
        .flatMap((tab) =>
          tab?.fileType === 'user' &&
          tab.source &&
          tab.source !== sourceLink.file
            ? [
                {
                  _id: tab.source,
                  name: tab.name ?? 'Document',
                  type: 'file' as const,
                  fileFormat: 'document' as const,
                },
              ]
            : []
        )
        .filter(
          (file, index, files) =>
            files.findIndex((other) => other._id === file._id) === index
        );

      return (
        <DocumentLinkDestination
          selectedText={sourceLink.text}
          openDocuments={openDocuments}
          limitMessage={
            panel.activeTabId
              ? 'The selected Document temporarily takes the place of this pane?s active tab.'
              : undefined
          }
          onAdd={finishSourceLink}
          onCancel={() => finishSourceLink()}
        />
      );
    }

    return (
      <BookLinkDestinationPane
        panel={panel}
        width={width}
        divisionColors={divisionColors}
      />
    );
  }

  return (
    <Flex
      as="section"
      aria-label={panel.direction === 'left' ? 'Left pane' : 'Right pane'}
      data-suhuf-pane={panel.direction}
      data-active-pane={panel.active ? '' : undefined}
      ref={pane}
      id={id}
      flex={basis ?? '1'}
      minW={0}
      minH={0}
      direction="column"
      bg={surface.content}
      {...workspaceFrame}
      borderColor={surface.gutter}
      borderTopWidth="2px"
      borderTopColor={panel.active ? suhufActiveAccent : surface.gutter}
      onFocus={focus}
      onPointerDown={focus}
      onClickCapture={(event) => {
        if (canFocus(event) && isAction(event.target)) {
          // Let the control finish its click before changing pane focus.
          window.setTimeout(() => focusPanel(panel.direction), 0);
        }
      }}
    >
      {renderPaneContent()}
    </Flex>
  );
}
