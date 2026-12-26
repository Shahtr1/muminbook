import { Flex, Tabs } from '@chakra-ui/react';
import { QuranDivisionType, READING_TEXT_SCALE } from '@muminbook/core';
import { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import { ReadingToolSidebar } from '@muminbook/web/reading/components/ReadingToolSidebar';
import { QuranDivisionListContent } from '@muminbook/web/reading/divisions/QuranDivisionListContent';
import { createReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import type { Surah } from '@muminbook/web/reading/types';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import {
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { LuPlay, LuX } from 'react-icons/lu';
import { BookmarksIcon } from '../icons/BookmarksIcon';
import {
  suhufScrollbarClassName,
  suhufScrollbarStyles,
} from '../scrollbar/SuhufScrollbar';
import { useWorkspaceTabBar } from './hooks/useWorkspaceTabBar';
import { sahihReadingAppearance } from './sahihReadingAppearance';
import { tafsirReadingAppearance } from './tafsirReadingAppearance';
import { WorkspaceAction } from './WorkspaceAction';
import { workspaceFrame, workspaceHeaderActions } from './workspaceAppearance';
import { WorkspaceTabStrip } from './WorkspaceTabStrip';
import { AyahJumpPopover } from './AyahJumpPopover';
import { SahihFootnotes, type FootnoteSelection } from './SahihFootnotes';
import { ReadingSidebar } from '../sidebar/ReadingSidebarPanel';
import { BookAnnotationListView } from '../sidebar/BookAnnotationsList';
import { MaximizedReadingControls } from './MaximizedReadingControls';
import { ReadingToolbarsToggle } from './ReadingToolbarsToggle';

type ReaderProps = ComponentProps<typeof ReadingViewPanel>;
type ReadingPosition = NonNullable<ReaderProps['initialPosition']>;

export type OfflineBookSettings = {
  position?: ReadingPosition;
  textScale?: number;
  bookmarks?: { uuid: number; label: string }[];
  footnotesOpen?: boolean;
};

export function OfflineLibrary({
  books,
  tabs,
  selected,
  onOpen,
  onClose,
  onRestore,
  showToolbars = true,
  onToggleToolbars,
  children,
  empty,
}: {
  books: readonly { value: string; label: string }[];
  tabs: readonly { value: string; label: string }[];
  selected: string;
  onOpen: (value: string) => void;
  onClose?: () => void;
  onRestore?: () => void;
  showToolbars?: boolean;
  onToggleToolbars?: () => void;
  children: ReactNode;
  empty: ReactNode;
}) {
  const { surface } = useSemanticColors();
  const tabBar = useWorkspaceTabBar({ divider: false });
  const available = books.filter(
    ({ value }) => !tabs.some((tab) => tab.value === value)
  );
  return (
    <>
      {onRestore && (
        <MaximizedReadingControls
          title="Offline Library"
          onRestore={onRestore}
          toolbarsControl={
            onToggleToolbars && (
              <ReadingToolbarsToggle
                visible={showToolbars}
                onToggle={onToggleToolbars}
              />
            )
          }
        />
      )}
      <Tabs.Root
        value={selected}
        onValueChange={({ value }) => onOpen(value)}
        variant="plain"
        size="sm"
        _horizontal={{ display: 'flex' }}
        flexDirection="column"
        flex="1"
        minW={0}
        minH={0}
        m={1}
        css={{ ...workspaceFrame, ...suhufScrollbarStyles }}
        borderColor={surface.gutter}
        bg={surface.content}
      >
        <Flex data-pane-tab-control="" css={tabBar} flexShrink={0} minW={0}>
          <WorkspaceTabStrip
            tabs={tabs}
            additionalTabs={available}
            selected={selected}
            label="Book tabs"
            overflowLabel="More book tabs"
            onSelect={onOpen}
          />
          {selected && onClose && (
            <Flex css={workspaceHeaderActions}>
              <WorkspaceAction
                label="Close book"
                icon={LuX}
                onClick={onClose}
                close
              />
            </Flex>
          )}
        </Flex>
        {selected ? (
          <Tabs.Content
            value={selected}
            flex="1"
            minW={0}
            minH={0}
            p={0}
            _horizontal={{ pt: 0 }}
            overflow="hidden"
            display="flex"
            flexDirection="column"
          >
            {children}
          </Tabs.Content>
        ) : (
          empty
        )}
      </Tabs.Root>
    </>
  );
}

export function OfflineBookReader({
  source,
  title,
  surahs,
  reader,
  settings,
  onChange,
  onPlay,
  showToolbars = true,
}: {
  source: string;
  title: string;
  surahs: Surah[];
  reader: NonNullable<ReaderProps['pageReader']>;
  settings: OfflineBookSettings;
  onChange: (patch: Partial<OfflineBookSettings>) => void;
  onPlay?: (surah: number, ayah: number) => void;
  showToolbars?: boolean;
}) {
  const [store] = useState(createReadingPassageStore);
  const passage = useSyncExternalStore(store.subscribe, store.getPassage);
  const [section, setSection] = useState<'list' | 'bookmarks'>();
  const [footnote, setFootnote] = useState<FootnoteSelection>();
  const [target, setTarget] = useState<{
    position?: ReadingPosition;
    surah: number;
    revision: number;
  }>({
    position: settings.position,
    surah: 1,
    revision: 0,
  });
  const bookmarks = settings.bookmarks ?? [];
  const isBookmarked = bookmarks.some(({ uuid }) => uuid === passage?.uuid);
  const textScale = settings.textScale ?? READING_TEXT_SCALE.default;
  const jump = (surah: number, uuid?: number) => {
    store.setPassage(undefined);
    const firstAyah =
      uuid ??
      1 +
        surahs
          .slice(0, surah - 1)
          .reduce((count, item) => count + item.totalAyat, 0);
    const position = { id: `ayah-${firstAyah}`, uuid: firstAyah, offset: 0 };
    onChange({ position });
    setTarget(({ revision }) => ({ surah, revision: revision + 1, position }));
    setSection(undefined);
  };
  const bookmarkAction = {
    saved: isBookmarked,
    disabled: !passage,
    content: <BookmarksIcon stacked={false} />,
    onClick: () => {
      if (passage)
        onChange({
          bookmarks: isBookmarked
            ? bookmarks.filter(({ uuid }) => uuid !== passage.uuid)
            : [
                ...bookmarks,
                {
                  uuid: passage.uuid,
                  label: `${surahs[passage.divisions.surah - 1]?.transliteration} ${passage.ayahNumber}`,
                },
              ],
        });
    },
  };
  return (
    <ReadingViewPanel
      source={source}
      surahs={surahs}
      readOnly
      showToolbars={showToolbars}
      pageReader={reader}
      passageStore={store}
      scrollbarClassName={suhufScrollbarClassName}
      translationAppearance={sahihReadingAppearance}
      tafsirAppearance={tafsirReadingAppearance}
      onFootnoteSelect={
        source === 'sahih'
          ? (uuid, id) => {
              setFootnote({ uuid, id, readingUuid: store.getPassage()?.uuid });
              onChange({ footnotesOpen: true });
            }
          : undefined
      }
      renderTranslationFooter={
        source === 'sahih'
          ? (ayat) => (
              <SahihFootnotes
                ayat={ayat}
                passageStore={store}
                selection={footnote}
                expanded={settings.footnotesOpen ?? false}
                onToggle={() =>
                  onChange({ footnotesOpen: !settings.footnotesOpen })
                }
              />
            )
          : undefined
      }
      division={{
        divisionType: QuranDivisionType.Surah,
        divisionNumber: target.surah,
      }}
      jumpRevision={target.revision}
      initialPosition={target.position}
      onPositionChange={(position) => onChange({ position })}
      textScale={textScale}
      renderReadingTools={() => (
        <ReadingToolSidebar
          showEditingTools={false}
          passageStore={store}
          textScale={textScale}
          bookmarkAction={bookmarkAction}
          renderPosition={(current) => (
            <AyahJumpPopover
              surah={current.divisions.surah}
              ayah={current.ayahNumber}
              surahs={surahs}
              onJump={(surah, ayah) =>
                jump(
                  surah,
                  ayah +
                    surahs
                      .slice(0, surah - 1)
                      .reduce((count, item) => count + item.totalAyat, 0)
                )
              }
            />
          )}
          leadingActions={
            onPlay && passage
              ? [
                  {
                    label: 'Play ayah',
                    content: <LuPlay />,
                    onClick: () =>
                      onPlay(passage.divisions.surah, passage.ayahNumber),
                  },
                ]
              : undefined
          }
          onTextScaleChange={(change) =>
            onChange({ textScale: textScale + change })
          }
        />
      )}
      sidebar={
        <ReadingSidebar
          sections={['list', 'bookmarks']}
          activeTab={section}
          panelLabel={section === 'list' ? 'Surahs' : 'Saved bookmarks'}
          onSelect={(tab) => {
            if (tab === 'list' || tab === 'bookmarks')
              setSection(section === tab ? undefined : tab);
          }}
        >
          {section === 'list' ? (
            <QuranDivisionListContent
              divisions={{
                surah: surahs,
                juz: [],
                manzil: [],
                hizb: [],
                ruku: [],
              }}
              filterType={QuranDivisionType.Surah}
              selection={{
                divisionType: QuranDivisionType.Surah,
                divisionNumber: passage?.divisions.surah ?? target.surah,
              }}
              onSelect={({ divisionNumber }) => jump(divisionNumber)}
              className={suhufScrollbarClassName}
            />
          ) : (
            <BookAnnotationListView
              mode="bookmarks"
              annotations={bookmarks.map(({ uuid, label }) => {
                let ayah = uuid;
                const surah = surahs.find(({ totalAyat }) => {
                  if (ayah <= totalAyat) return true;
                  ayah -= totalAyat;
                  return false;
                });
                return {
                  _id: String(uuid),
                  type: 'bookmark' as const,
                  label: `${title} · ${surah ? `${surah.uuid}:${ayah}` : label}`,
                  selectedText: '',
                  uuid,
                  surah: surah?.uuid ?? 1,
                };
              })}
              open={({ uuid, surah }) => jump(surah, uuid)}
              remove={(id) =>
                onChange({
                  bookmarks: bookmarks.filter(
                    ({ uuid }) => String(uuid) !== id
                  ),
                })
              }
            />
          )}
        </ReadingSidebar>
      }
    />
  );
}
