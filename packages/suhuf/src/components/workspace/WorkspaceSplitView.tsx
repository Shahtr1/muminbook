import { Flex, Text } from '@chakra-ui/react';
import { AyahPlaybackButton } from './AyahPlaybackButton';
import {
  QuranDivisionType,
  READING_TEXT_SCALE,
  type QuranDivisionColors,
} from '@muminbook/core';
import type {
  AyahContent,
  QuranDivisionSelection,
} from '@muminbook/web/reading/types';
import { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import { createReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import { Loader } from '@muminbook/web/ui/Loader';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useState,
  type ReactNode,
} from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import type { SuhufPanel } from '../../types';
import { useWorkspacePosition } from '../../hooks/useWorkspacePosition';
import { WelcomePanel } from '../panels/WelcomePanel';
import { suhufScrollbarClassName } from '../scrollbar/SuhufScrollbar';
import { ReadingSidebarPanel } from '../sidebar/ReadingSidebarPanel';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { suhufActiveAccent } from '../../suhufIdentity';
import { suhufAyahBackgrounds } from '../../suhufColors';
import { FilePreview } from './FilePreview';
import { PaneTabs } from './PaneTabs';
import { getActivePaneTab, readingFileKey } from '../../workspaceTabs';
import {
  legacyPanePositions,
  panelPositionIdentity,
} from '../../workspacePositionKey';
import {
  workspaceFrame,
  workspacePaneBasis,
  workspacePaneMinHeight,
  workspaceResizeRange,
} from './workspaceAppearance';
import { useWorkspacePaneSize } from '../../hooks/useWorkspacePaneSize';
import { useQuranReadingPreferences } from '../../hooks/useQuranReadingPreferences';
import { QuranReadingSettings } from './QuranReadingSettings';
import { useQuranRecitation } from '../../hooks/useQuranRecitation';
import { recitableQuranSource } from '../../recitationSource';

const EditorViewPanel = lazy(() =>
  import('../panels/EditorViewPanel').then(({ EditorViewPanel }) => ({
    default: EditorViewPanel,
  }))
);

function PanelContent({
  panel,
  width,
  divisionColors,
}: {
  panel: SuhufPanel;
  width: number;
  divisionColors?: QuranDivisionColors;
}) {
  const {
    showReadingToolbars,
    surahs,
    quranStructure,
    selectDivision,
    readingFiles,
    updateReadingFile,
    recitationJump,
    layout,
  } = useSuhufWorkspaceContext();
  const [passageStore] = useState(createReadingPassageStore);
  const [navigationRevision, setNavigationRevision] = useState(0);
  const jump =
    recitationJump?.direction === panel.direction &&
    recitationJump.tabId === panel.activeTabId
      ? recitationJump
      : undefined;
  const recitation = useQuranRecitation(
    panel.source === recitableQuranSource ? panel.activeTabId : undefined
  );
  const { select, pending } = recitation;
  const following = Boolean(layout.followRecitation && recitation.playing);
  useEffect(() => {
    if (following) setNavigationRevision(0);
  }, [following]);
  const wrapMarker = useCallback(
    (ayah: AyahContent, marker: ReactNode) => (
      <AyahPlaybackButton
        ayah={ayah.ayahNumber}
        disabled={pending}
        onSelect={() => void select?.(ayah)}
      >
        {marker}
      </AyahPlaybackButton>
    ),
    [pending, select]
  );
  const identity = panelPositionIdentity(panel);
  const { position, savePosition } = useWorkspacePosition(
    identity,
    panel.scrollPosition,
    legacyPanePositions(panel.direction, identity)
  );

  if (panel.fileType === 'reading' && panel.source) {
    const source = panel.source;
    const textScale =
      readingFiles[readingFileKey(source)]?.textScale ??
      READING_TEXT_SCALE.default;
    const filterType =
      panel.divisionFilter ??
      panel.division?.divisionType ??
      QuranDivisionType.Surah;
    const jumpToDivision = (division: QuranDivisionSelection) => {
      passageStore.setPassage(undefined);
      setNavigationRevision((revision) => revision + 1);
      selectDivision(panel.direction, division);
    };
    return (
      <>
        {recitation.error && (
          <Text role="alert" px="2" fontSize="sm">
            {recitation.error}
          </Text>
        )}
        <ReadingViewPanel
          source={source}
          textScale={textScale}
          onTextScaleChange={(change) =>
            updateReadingFile(source, (settings) => ({
              textScale: Math.min(
                READING_TEXT_SCALE.max,
                Math.max(
                  READING_TEXT_SCALE.min,
                  (settings.textScale ?? READING_TEXT_SCALE.default) + change
                )
              ),
            }))
          }
          showToolbars={showReadingToolbars}
          division={panel.division}
          surahs={surahs}
          quranStructure={quranStructure}
          sidebar={
            <ReadingSidebarPanel
              panel={panel}
              paneWidth={width}
              passageStore={passageStore}
              filterType={filterType}
              divisionColors={divisionColors}
              onSelectDivision={jumpToDivision}
            />
          }
          scrollbarClassName={suhufScrollbarClassName}
          initialPosition={
            following
              ? undefined
              : (jump?.position ??
                (navigationRevision === 0 ? position : undefined))
          }
          onPositionChange={following ? undefined : savePosition}
          navigationRevision={following ? 0 : navigationRevision}
          jumpRevision={following ? undefined : jump?.revision}
          scrollLocked={following}
          followUuid={following ? recitation.ayahUuid : undefined}
          passageStore={passageStore}
          filterType={filterType}
          divisionColors={divisionColors}
          quranInteraction={{
            backgrounds: suhufAyahBackgrounds,
            active: recitation.active,
            highlightColor: suhufActiveAccent,
            wrapMarker: select ? wrapMarker : undefined,
          }}
        />
      </>
    );
  }
  if (panel.fileType === 'user') {
    const tab = getActivePaneTab(panel);
    if (tab?.source && tab.name)
      return (
        <FilePreview
          id={tab.source}
          name={tab.name}
          direction={panel.direction}
        />
      );
    return (
      <Suspense fallback={<Loader />}>
        <EditorViewPanel position={position} onPositionChange={savePosition} />
      </Suspense>
    );
  }
  return <WelcomePanel />;
}

function WorkspacePane({
  panel,
  id,
  basis,
  preferences,
}: {
  panel: SuhufPanel;
  id?: string;
  basis?: string;
  preferences: ReturnType<typeof useQuranReadingPreferences>;
}) {
  const { focusPanel } = useSuhufWorkspaceContext();
  const { surface } = useSemanticColors();
  const [pane, width] = useParentWidth();
  const { colors, save, loading, recordingSetId } = preferences;
  const focus = (event: { target: EventTarget }) => {
    if (
      event.target instanceof Element &&
      event.target.closest('[data-pane-tab-control]')
    )
      return;
    focusPanel(panel.direction);
  };
  return (
    <Flex
      as="section"
      aria-label={panel.direction === 'left' ? 'Left pane' : 'Right pane'}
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
    >
      <PaneTabs
        panel={panel}
        readingSettings={
          panel.active ? (
            <QuranReadingSettings
              key={panel.activeTabId}
              colors={colors}
              recordingSetId={recordingSetId}
              loading={loading}
              onSave={save.mutateAsync}
            />
          ) : undefined
        }
      >
        <PanelContent
          key={panel.activeTabId}
          panel={panel}
          width={width}
          divisionColors={colors}
        />
      </PaneTabs>
    </Flex>
  );
}

export function WorkspaceSplitView({
  stacked,
  paneMinimum,
}: {
  stacked: boolean;
  paneMinimum: number;
}) {
  const { layout, panels, updateLayout, focusMode } =
    useSuhufWorkspaceContext();
  const preferences = useQuranReadingPreferences();
  const [split, { width, height }] = useWorkspacePaneSize(
    stacked ? 'height' : 'width'
  );
  const primaryId = useId();
  const ratioKey = stacked ? 'mobileSplitRatio' : 'splitRatio';
  const [first, second] = layout[ratioKey] ?? [];
  const saved =
    Number.isFinite(first) && Number.isFinite(second) && first + second > 0
      ? Math.round((100 * first) / (first + second))
      : stacked
        ? 50
        : 75;
  const minimum = stacked ? workspacePaneMinHeight : paneMinimum;
  const { min, max } = workspaceResizeRange(
    stacked ? height : width,
    minimum,
    minimum
  );
  const size = Math.max(min, Math.min(max, saved));
  const secondPanel = layout.isSplit ? panels[1] : undefined;

  return (
    <Flex
      ref={split}
      w="100%"
      display={focusMode === 'bottom' ? 'none' : 'flex'}
      flex="1"
      minW={0}
      minH={0}
      direction={stacked ? 'column' : 'row'}
    >
      <WorkspacePane
        panel={panels[0]}
        preferences={preferences}
        id={primaryId}
        basis={secondPanel ? workspacePaneBasis(size) : undefined}
      />
      {secondPanel && (
        <WorkspaceResizeHandle
          key={ratioKey}
          label="Resize workspace split"
          controls={primaryId}
          vertical={!stacked}
          value={size}
          min={min}
          max={max}
          onCommit={(next) => updateLayout({ [ratioKey]: [next, 100 - next] })}
        />
      )}
      {secondPanel && (
        <WorkspacePane panel={secondPanel} preferences={preferences} />
      )}
    </Flex>
  );
}
