import { Flex } from '@chakra-ui/react';
import {
  QuranDivisionType,
  READING_TEXT_SCALE,
  type QuranDivisionColors,
} from '@muminbook/core';
import type { QuranDivisionSelection } from '@muminbook/web/reading/types';
import { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import { createReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import { Loader } from '@muminbook/web/ui/Loader';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { useSafeBreakpointValue } from '@muminbook/web/ui/hooks/useSafeBreakpointValue';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import {
  lazy,
  Suspense,
  useCallback,
  useId,
  useLayoutEffect,
  useState,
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
import { useQuranRecitation } from '../../hooks/useQuranRecitation';
import { AyahJumpPopover } from './AyahJumpPopover';
import { sahihReadingAppearance } from './sahihReadingAppearance';
import { tafsirReadingAppearance } from './tafsirReadingAppearance';
import { SahihFootnotes, type FootnoteSelection } from './SahihFootnotes';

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
    suhuf,
    showReadingToolbars,
    surahs,
    quranStructure,
    selectDivision,
    readingFiles,
    updateReadingFile,
    readerJump,
    clearReaderJump,
    navigateToAyah,
    selectConnectionPassage,
  } = useSuhufWorkspaceContext();
  const [passageStore] = useState(createReadingPassageStore);
  const recitation = useQuranRecitation(
    panel.fileType === 'reading' ? panel.activeTabId : null,
    panel.source,
    panel.active,
    passageStore
  );
  const defaultFootnotesOpen = useSafeBreakpointValue({
    base: false,
    sm: true,
  });
  const [footnotesOverride, setFootnotesOpen] = useState<boolean>();
  const footnotesOpen = footnotesOverride ?? defaultFootnotesOpen ?? false;
  const [footnoteSelection, setFootnoteSelection] =
    useState<FootnoteSelection>();
  const openFootnote = useCallback(
    (uuid: number, id: number) => {
      setFootnoteSelection({
        uuid,
        id,
        readingUuid: passageStore.getPassage()?.uuid,
      });
      setFootnotesOpen(true);
    },
    [passageStore]
  );
  const [navigationRevision, setNavigationRevision] = useState(0);
  const [jumpRevision, setJumpRevision] = useState(0);
  const pendingJump =
    readerJump?.direction === panel.direction &&
    readerJump.tabId === panel.activeTabId &&
    readerJump.revision > jumpRevision
      ? readerJump
      : undefined;
  useLayoutEffect(() => {
    if (!pendingJump) return;
    setJumpRevision(pendingJump.revision);
    clearReaderJump(pendingJump.revision);
  }, [clearReaderJump, pendingJump]);
  const identity = panelPositionIdentity(panel);
  const { position, savePosition } = useWorkspacePosition(
    identity,
    panel.scrollPosition,
    legacyPanePositions(panel.direction, identity)
  );

  if (panel.fileType === 'reading' && panel.source) {
    const source = panel.source;
    const tabId = panel.activeTabId;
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
      <ReadingViewPanel
        source={source}
        onPassageSelect={(passage) => {
          const surahId = surahs.find(
            (surah) => surah.uuid === passage.divisions.surah
          )?._id;
          selectConnectionPassage(
            source,
            passage,
            recitation.select && surahId
              ? () => {
                  void recitation.select?.(
                    {
                      uuid: passage.uuid,
                      ayahNumber: passage.ayahNumber,
                      surahId,
                    },
                    false
                  );
                }
              : undefined
          );
        }}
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
          pendingJump
            ? {
                id: `ayah-${pendingJump.uuid}`,
                uuid: pendingJump.uuid,
                offset: 0,
              }
            : navigationRevision === 0
              ? position
              : undefined
        }
        onPositionChange={savePosition}
        navigationRevision={navigationRevision}
        jumpRevision={pendingJump?.revision ?? jumpRevision}
        passageStore={passageStore}
        translationAppearance={sahihReadingAppearance}
        tafsirAppearance={tafsirReadingAppearance}
        onFootnoteSelect={source === 'sahih' ? openFootnote : undefined}
        renderTranslationFooter={
          source === 'sahih'
            ? (ayat) => (
                <SahihFootnotes
                  ayat={ayat}
                  passageStore={passageStore}
                  selection={footnoteSelection}
                  expanded={footnotesOpen}
                  onToggle={() => {
                    setFootnoteSelection(undefined);
                    setFootnotesOpen(!footnotesOpen);
                  }}
                />
              )
            : undefined
        }
        renderPosition={
          tabId && surahs.length
            ? (passage) => (
                <AyahJumpPopover
                  surah={passage.divisions.surah}
                  ayah={passage.ayahNumber}
                  surahs={surahs}
                  onJump={(surah, ayah) =>
                    navigateToAyah(`${suhuf._id}:${tabId}`, surah, ayah)
                  }
                />
              )
            : undefined
        }
        filterType={filterType}
        divisionColors={divisionColors}
        quranInteraction={{
          backgrounds: suhufAyahBackgrounds,
        }}
      />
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
  divisionColors,
}: {
  panel: SuhufPanel;
  id?: string;
  basis?: string;
  divisionColors: QuranDivisionColors;
}) {
  const { focusPanel } = useSuhufWorkspaceContext();
  const { surface } = useSemanticColors();
  const [pane, width] = useParentWidth();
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
    >
      <PaneTabs panel={panel}>
        <PanelContent
          key={panel.activeTabId}
          panel={panel}
          width={width}
          divisionColors={divisionColors}
        />
      </PaneTabs>
    </Flex>
  );
}

export function WorkspaceSplitView({
  stacked,
  paneMinimum,
  divisionColors,
}: {
  stacked: boolean;
  paneMinimum: number;
  divisionColors: QuranDivisionColors;
}) {
  const { layout, panels, updateLayout, focusMode } =
    useSuhufWorkspaceContext();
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
        divisionColors={divisionColors}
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
        <WorkspacePane panel={secondPanel} divisionColors={divisionColors} />
      )}
    </Flex>
  );
}
