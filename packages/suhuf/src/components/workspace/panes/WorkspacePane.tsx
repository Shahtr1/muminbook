import { Flex } from '@chakra-ui/react';
import { type QuranDivisionColors } from '@muminbook/core';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { suhufActiveAccent } from '../../../suhufIdentity';
import type { SuhufPanel } from '../../../types';
import { useSuhufWorkspaceContext } from '../../../workspace/hooks/useSuhufWorkspaceContext';
import { getActivePaneTab } from '../../../workspace/workspaceTabs';
import { DocumentLinkPicker } from '../DocumentLinkPicker';
import { PaneTabs } from '../PaneTabs';
import { workspaceFrame } from '../workspaceAppearance';
import { BookLinkPicker } from './BookLinkPicker';
import { WorkspacePaneContent } from './WorkspacePaneContent';

export function WorkspacePane({
  panel: pane,
  id,
  basis,
  divisionColors,
}: {
  panel: SuhufPanel;
  id?: string;
  basis?: string;
  divisionColors: QuranDivisionColors;
}) {
  const {
    focusPanel,
    sourceLink: linkSelection,
    finishSourceLink: finishLinkSelection,
    panels: workspacePanes,
  } = useSuhufWorkspaceContext();

  const { surface } = useSemanticColors();

  const [paneRef, width] = useParentWidth();

  const canFocus = (event: {
    target: EventTarget;
    currentTarget: EventTarget;
  }) =>
    !linkSelection &&
    !pane.active &&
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
    focusPanel(pane.direction);
  };

  function renderTabsOrLinkPicker() {
    const isPaneWithSelectedText = linkSelection?.direction === pane.direction;
    if (!linkSelection || isPaneWithSelectedText) {
      return (
        <PaneTabs panel={pane}>
          <WorkspacePaneContent
            key={pane.activeTabId}
            panel={pane}
            width={width}
            divisionColors={divisionColors}
          />
        </PaneTabs>
      );
    }

    if (linkSelection.kind === 'document') {
      const activeTab = getActivePaneTab(pane);
      const allOpenTabs = workspacePanes.flatMap(
        (workspacePane) => workspacePane.tabs ?? []
      );
      const linkableDocuments = [activeTab, ...allOpenTabs]
        .flatMap((tab) => {
          if (
            tab?.fileType !== 'user' ||
            !tab.source ||
            tab.source === linkSelection.file
          )
            return [];

          return [
            {
              _id: tab.source,
              name: tab.name ?? 'Document',
              type: 'file' as const,
              fileFormat: 'document' as const,
            },
          ];
        })
        .filter(
          (document, index, documents) =>
            documents.findIndex((other) => other._id === document._id) === index
        );
      const activeTabReplacementMessage = pane.activeTabId
        ? 'The selected Document temporarily takes the place of this pane?s active tab.'
        : undefined;

      return (
        <DocumentLinkPicker
          selectedText={linkSelection.text}
          openDocuments={linkableDocuments}
          limitMessage={activeTabReplacementMessage}
          onAdd={finishLinkSelection}
          onCancel={() => finishLinkSelection()}
        />
      );
    }

    return (
      <BookLinkPicker
        panel={pane}
        width={width}
        divisionColors={divisionColors}
      />
    );
  }

  return (
    <Flex
      as="section"
      aria-label={pane.direction === 'left' ? 'Left pane' : 'Right pane'}
      data-suhuf-pane={pane.direction}
      data-active-pane={pane.active ? '' : undefined}
      ref={paneRef}
      id={id}
      flex={basis ?? '1'}
      minW={0}
      minH={0}
      direction="column"
      bg={surface.content}
      {...workspaceFrame}
      borderColor={surface.gutter}
      borderTopWidth="2px"
      borderTopColor={pane.active ? suhufActiveAccent : surface.gutter}
      onFocus={focus}
      onPointerDown={focus}
      onClickCapture={(event) => {
        if (canFocus(event) && isAction(event.target)) {
          // Let the control finish its click before changing pane focus.
          window.setTimeout(() => focusPanel(pane.direction), 0);
        }
      }}
    >
      {renderTabsOrLinkPicker()}
    </Flex>
  );
}
