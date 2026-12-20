import { Button, Flex, NativeSelect, Text } from '@chakra-ui/react';
import {
  maxSuhufFileTabs,
  QuranDivisionType,
  type QuranDivisionColors,
  type QuranPassage,
} from '@muminbook/core';
import type { QuranDivisionSelection } from '@muminbook/web/reading/types';
import { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import { createReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import { Loader } from '@muminbook/web/ui/Loader';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import {
  lazy,
  Suspense,
  useEffect,
  useId,
  useLayoutEffect,
  useState,
} from 'react';
import {
  quranAyahUuid,
  useSuhufWorkspaceContext,
} from '../../SuhufWorkspaceContext';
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
import { useReadingTextScale } from '../../hooks/useQuranReadingPreferences';
import { AyahJumpPopover } from './AyahJumpPopover';
import { sahihReadingAppearance } from './sahihReadingAppearance';
import { tafsirReadingAppearance } from './tafsirReadingAppearance';
import { SahihFootnotes, type FootnoteSelection } from './SahihFootnotes';
import { useBooks } from '@muminbook/web/reading/hooks/useBooks';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { useQuery } from '@tanstack/react-query';
import { eligibleConnectionBooks } from '../../connections';
import { citationQueryKey, getPassageCitation } from '../../suhuf.service';

const EditorViewPanel = lazy(() =>
  import('../panels/EditorViewPanel').then(({ EditorViewPanel }) => ({
    default: EditorViewPanel,
  }))
);

function PanelContent({
  panel,
  width,
  divisionColors,
  onDestinationSelect,
}: {
  panel: SuhufPanel;
  width: number;
  divisionColors?: QuranDivisionColors;
  onDestinationSelect?: (passage: QuranPassage) => void;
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
  const readingSettings = panel.source
    ? readingFiles[readingFileKey(panel.source)]
    : undefined;
  const { textScale, onTextScaleChange } = useReadingTextScale(panel.source, {
    legacyScale: readingSettings?.textScale,
  });
  const [passageStore] = useState(createReadingPassageStore);
  const recitation = useQuranRecitation(
    panel.fileType === 'reading' && !onDestinationSelect
      ? panel.activeTabId
      : null,
    panel.source,
    panel.active,
    passageStore
  );
  const [footnoteSelection, setFootnoteSelection] =
    useState<FootnoteSelection>();
  const [navigationRevision, setNavigationRevision] = useState(0);
  const [jumpRevision, setJumpRevision] = useState(0);
  const [destinationJump, setDestinationJump] = useState<{
    uuid: number;
    revision: number;
  }>();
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
    const footnotesOpen = readingSettings?.footnotesOpen ?? true;
    const openFootnote = (uuid: number, id: number) => {
      setFootnoteSelection({
        uuid,
        id,
        readingUuid: passageStore.getPassage()?.uuid,
      });
      if (!footnotesOpen)
        updateReadingFile(source, () => ({ footnotesOpen: true }));
    };
    const filterType =
      panel.divisionFilter ??
      panel.division?.divisionType ??
      QuranDivisionType.Surah;
    const jumpToDivision = (division: QuranDivisionSelection) => {
      passageStore.setPassage(undefined);
      setNavigationRevision((revision) => revision + 1);
      selectDivision(panel.direction, division);
    };
    const jump = onDestinationSelect ? destinationJump : pendingJump;
    return (
      <ReadingViewPanel
        source={source}
        onPassageSelect={
          onDestinationSelect ??
          ((passage) => {
            const surahId = surahs.find(
              (surah) => surah.uuid === passage.divisions.surah
            )?._id;
            selectConnectionPassage(
              source,
              passage,
              panel.direction,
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
          })
        }
        textScale={textScale}
        onTextScaleChange={onDestinationSelect ? undefined : onTextScaleChange}
        showToolbars={onDestinationSelect ? true : showReadingToolbars}
        toolbarOrientation={onDestinationSelect ? 'horizontal' : 'vertical'}
        division={panel.division}
        surahs={surahs}
        quranStructure={quranStructure}
        sidebar={
          !onDestinationSelect && (
            <ReadingSidebarPanel
              panel={panel}
              paneWidth={width}
              passageStore={passageStore}
              filterType={filterType}
              divisionColors={divisionColors}
              onSelectDivision={jumpToDivision}
            />
          )
        }
        scrollbarClassName={suhufScrollbarClassName}
        initialPosition={
          jump
            ? {
                id: `ayah-${jump.uuid}`,
                uuid: jump.uuid,
                offset: 0,
              }
            : navigationRevision === 0
              ? position
              : undefined
        }
        onPositionChange={onDestinationSelect ? undefined : savePosition}
        navigationRevision={navigationRevision}
        jumpRevision={jump?.revision ?? jumpRevision}
        passageStore={passageStore}
        translationAppearance={sahihReadingAppearance}
        tafsirAppearance={tafsirReadingAppearance}
        onFootnoteSelect={
          source === 'sahih' && !onDestinationSelect ? openFootnote : undefined
        }
        renderTranslationFooter={
          source === 'sahih' && !onDestinationSelect
            ? (ayat) => (
                <SahihFootnotes
                  ayat={ayat}
                  passageStore={passageStore}
                  selection={footnoteSelection}
                  expanded={footnotesOpen}
                  onToggle={() => {
                    setFootnoteSelection(undefined);
                    updateReadingFile(source, (settings) => ({
                      footnotesOpen: !(settings.footnotesOpen ?? true),
                    }));
                  }}
                />
              )
            : undefined
        }
        renderPosition={
          (tabId || onDestinationSelect) && surahs.length
            ? (passage) => {
                const reference = (
                  <AyahJumpPopover
                    surah={passage.divisions.surah}
                    ayah={passage.ayahNumber}
                    surahs={surahs}
                    onJump={(surah, ayah) => {
                      if (!onDestinationSelect) {
                        navigateToAyah(`${suhuf._id}:${tabId}`, surah, ayah);
                        return;
                      }
                      const uuid = quranAyahUuid(surahs, surah, ayah);
                      if (uuid)
                        setDestinationJump((previous) => ({
                          uuid,
                          revision: (previous?.revision ?? 0) + 1,
                        }));
                    }}
                  />
                );
                return onDestinationSelect ? (
                  <Flex align="center" gap="1">
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => onDestinationSelect(passage)}
                    >
                      Use this passage
                    </Button>
                    {reference}
                  </Flex>
                ) : (
                  reference
                );
              }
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

function LinkDestinationPane({
  panel,
  width,
  divisionColors,
}: {
  panel: SuhufPanel;
  width: number;
  divisionColors: QuranDivisionColors;
}) {
  const { sourceLink, finishSourceLink, panels } = useSuhufWorkspaceContext();
  const { books } = useBooks();
  const appearance = useWindowInputAppearance();
  const { border, surface } = useSemanticColors();
  const [requestedSource, setRequestedSource] = useState<string>();
  const [selected, setSelected] = useState<{ source: string; uuid: number }>();
  const tabs = panels.flatMap(({ tabs }) => tabs ?? []);
  const atLimit = tabs.length >= maxSuhufFileTabs;
  const available = eligibleConnectionBooks(books).filter(
    (book) =>
      !atLimit ||
      Boolean(panel.activeTabId) ||
      tabs.some((tab) => tab.fileType === 'reading' && tab.source === book.uuid)
  );
  const source =
    available.find((book) => book.uuid === (requestedSource ?? panel.source))
      ?.uuid ?? available[0]?.uuid;
  const uuid = selected?.source === source ? selected?.uuid : undefined;
  const result = useQuery({
    queryKey: [...citationQueryKey, source, uuid],
    queryFn: ({ signal }) => getPassageCitation(source!, uuid!, signal),
    enabled: Boolean(source && uuid),
    retry: false,
  });
  return (
    <Flex direction="column" flex="1" minH="0" minW="0">
      <Flex
        direction="column"
        gap="2"
        p="2"
        bg={surface.base}
        borderBottomWidth="1px"
        borderColor={border.default}
      >
        <Text fontWeight="semibold">Choose link destination</Text>
        <Text fontSize="sm" truncate>
          {sourceLink?.text}
        </Text>
        <NativeSelect.Root size="sm" disabled={!available.length}>
          <NativeSelect.Field
            aria-label="Source book"
            css={appearance?.css}
            value={source ?? ''}
            onChange={(event) => {
              setRequestedSource(event.target.value);
              setSelected(undefined);
            }}
          >
            {available.map((book) => (
              <option key={book.uuid} value={book.uuid}>
                {book.label}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
        {atLimit && (
          <Text fontSize="xs">
            {panel.activeTabId
              ? 'The selected book temporarily takes the place of this pane’s active tab.'
              : 'Choose an open book, or cancel and close a tab to make room.'}
          </Text>
        )}
        <Flex align="center" gap="2" wrap="wrap">
          <Text fontSize="sm" role="status">
            {result.isError
              ? 'Couldn’t verify the passage.'
              : (result.data?.citation.label ??
                (uuid
                  ? 'Checking passage…'
                  : 'Select text in the book to choose its passage.'))}
          </Text>
          {result.isError && (
            <Button size="sm" onClick={() => void result.refetch()}>
              Retry
            </Button>
          )}
          <Button
            size="sm"
            disabled={!result.data || result.isError}
            onClick={() => {
              if (result.data) finishSourceLink(result.data.citation);
            }}
          >
            Add link
          </Button>
          <Button size="sm" variant="ghost" onClick={() => finishSourceLink()}>
            Cancel
          </Button>
        </Flex>
      </Flex>
      {source && (
        <PanelContent
          key={source}
          panel={
            source === panel.source && panel.fileType === 'reading'
              ? panel
              : {
                  direction: panel.direction,
                  active: false,
                  fileType: 'reading',
                  source,
                }
          }
          width={width}
          divisionColors={divisionColors}
          onDestinationSelect={(passage) =>
            setSelected({ source, uuid: passage.uuid })
          }
        />
      )}
    </Flex>
  );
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
  const { focusPanel, sourceLink } = useSuhufWorkspaceContext();
  const { surface } = useSemanticColors();
  const [pane, width] = useParentWidth();
  const focus = (event: { target: EventTarget }) => {
    if (sourceLink) return;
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
      {sourceLink && sourceLink.direction !== panel.direction ? (
        <LinkDestinationPane
          panel={panel}
          width={width}
          divisionColors={divisionColors}
        />
      ) : (
        <PaneTabs panel={panel}>
          <PanelContent
            key={panel.activeTabId}
            panel={panel}
            width={width}
            divisionColors={divisionColors}
          />
        </PaneTabs>
      )}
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
  const {
    layout,
    panels,
    updateLayout,
    focusMode,
    sourceLink,
    finishSourceLink,
  } = useSuhufWorkspaceContext();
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
  const secondPanel = layout.isSplit || sourceLink ? panels[1] : undefined;
  useEffect(() => {
    if (!sourceLink) return;
    function cancel(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) finishSourceLink();
    }
    function confirmLeave(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('keydown', cancel);
    window.addEventListener('beforeunload', confirmLeave);
    return () => {
      window.removeEventListener('keydown', cancel);
      window.removeEventListener('beforeunload', confirmLeave);
    };
  }, [sourceLink, finishSourceLink]);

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
      {secondPanel && !sourceLink && (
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
