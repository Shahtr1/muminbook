import { Button, Flex, Stack, Tabs, Text } from '@chakra-ui/react';
import { QuranDivisionType, READING_TEXT_SCALE } from '@muminbook/core';
import { ReadingViewPanel } from '@muminbook/web/reading/components/ReadingViewPanel';
import { ReadingToolSidebar } from '@muminbook/web/reading/components/ReadingToolSidebar';
import { QuranDivisionListContent } from '@muminbook/web/reading/divisions/QuranDivisionListContent';
import { createReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import type { Surah } from '@muminbook/web/reading/types';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { NoMatchingResults } from '@muminbook/web/ui/NoMatchingResults';
import {
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { FaList } from 'react-icons/fa';
import { LuPlay, LuPlus, LuX } from 'react-icons/lu';
import { suhufWindowAppearance } from '../../suhufIdentity';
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
  children,
  empty,
}: {
  books: readonly { value: string; label: string }[];
  tabs: readonly { value: string; label: string }[];
  selected: string;
  onOpen: (value: string) => void;
  onClose: () => void;
  children: ReactNode;
  empty: ReactNode;
}) {
  const [choosing, setChoosing] = useState(false);
  const { surface } = useSemanticColors();
  const tabBar = useWorkspaceTabBar({ divider: false });
  return (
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
          selected={selected}
          label="Book tabs"
          overflowLabel="More book tabs"
          onSelect={onOpen}
        />
        <Flex css={workspaceHeaderActions}>
          <WorkspaceAction
            label="Open a saved book"
            icon={LuPlus}
            onClick={() => setChoosing(!choosing)}
            aria-expanded={choosing}
          />
          {selected && (
            <WorkspaceAction
              label="Close book"
              icon={LuX}
              onClick={onClose}
              close
            />
          )}
        </Flex>
      </Flex>
      {choosing && (
        <Flex p={2} gap={1} wrap="wrap" bg={surface.base}>
          {books.map(({ value, label }) => (
            <Button
              key={value}
              size="xs"
              variant="outline"
              onClick={() => {
                onOpen(value);
                setChoosing(false);
              }}
            >
              {label}
            </Button>
          ))}
          {books.length === 0 && <Text fontSize="sm">No saved books</Text>}
        </Flex>
      )}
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
  );
}

export function OfflineBookReader({
  source,
  surahs,
  reader,
  settings,
  onChange,
  onPlay,
}: {
  source: string;
  surahs: Surah[];
  reader: NonNullable<ReaderProps['pageReader']>;
  settings: OfflineBookSettings;
  onChange: (patch: Partial<OfflineBookSettings>) => void;
  onPlay?: (surah: number, ayah: number) => void;
}) {
  const [store] = useState(createReadingPassageStore);
  const passage = useSyncExternalStore(store.subscribe, store.getPassage);
  const [section, setSection] = useState<'surahs' | 'bookmarks'>();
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
  const { border, surface, icon } = useSemanticColors();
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
          readOnly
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
        <Flex
          m="3px"
          ms={0}
          ps="3px"
          position="relative"
          zIndex={3}
          flexShrink={0}
        >
          <Flex
            align="center"
            direction="column"
            css={suhufWindowAppearance.readerRail.surface}
          >
            <WorkspaceAction
              label="Surahs"
              icon={FaList}
              aria-pressed={section === 'surahs'}
              css={suhufWindowAppearance.readerRail.button}
              onClick={() =>
                setSection(section === 'surahs' ? undefined : 'surahs')
              }
            />
            <WorkspaceAction
              label="Bookmarks"
              icon={<BookmarksIcon />}
              aria-pressed={section === 'bookmarks'}
              css={suhufWindowAppearance.readerRail.button}
              onClick={() =>
                setSection(section === 'bookmarks' ? undefined : 'bookmarks')
              }
            />
          </Flex>
          {section && (
            <Stack
              as="section"
              aria-label={section === 'surahs' ? 'Surahs' : 'Saved bookmarks'}
              position="absolute"
              insetInlineStart="100%"
              h="full"
              w={{ base: '160px', md: '240px' }}
              bg={surface.base}
              borderWidth="1px"
              borderColor={border.default}
              overflowY="auto"
              color={icon.default}
              p={1}
              className={suhufScrollbarClassName}
            >
              {section === 'surahs' ? (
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
              ) : bookmarks.length ? (
                bookmarks.map(({ uuid, label }) => (
                  <Button
                    key={uuid}
                    size="xs"
                    variant="ghost"
                    justifyContent="start"
                    onClick={() => jump(1, uuid)}
                  >
                    {label}
                  </Button>
                ))
              ) : (
                <NoMatchingResults
                  flex="1"
                  minH={0}
                  title="No bookmarks yet."
                  fontSize="xs"
                />
              )}
            </Stack>
          )}
        </Flex>
      }
    />
  );
}
