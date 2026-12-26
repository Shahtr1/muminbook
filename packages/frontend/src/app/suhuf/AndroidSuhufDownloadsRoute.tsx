import { Button, chakra, Flex, Stack, Text } from '@chakra-ui/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MaximizeReadingAction,
  OfflineBookReader,
  OfflineLibrary,
  suhufIdentity,
  suhufWindowAppearance,
} from '@muminbook/suhuf';
import {
  chapterRecitation,
  quranRecitationCatalog,
} from '@muminbook/web/reading/api/quranRecitations';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { windowTabActionStyles } from '@muminbook/web/ui/theme/WindowTabAppearance';
import { useToast } from '@muminbook/web/ui/toast/toast';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useAuth from '@/features/auth/useAuth';
import { SignInIcon } from '../icons/SignInIcon';
import { WindowNavbar } from '../navigation/WindowNavbar';
import { getPreviousNonWindowPath } from '../navigation/updateNavigationPath';
import { useOnline } from '../platform/useOnline';
import {
  isOfflineBookSource,
  offlineBookNames,
  protectedBooks,
  readOfflinePassages,
  saveOfflineEdition,
} from './androidOfflineBooks';
import {
  closeOfflineTab,
  offlineWorkspaceQuery,
  writeOfflineWorkspace,
  type OfflineWorkspace,
} from './androidOfflineWorkspace';
import { androidSuhufDownloadsPath } from './androidSuhufPaths';
import {
  offlineEditionsKey,
  useAndroidOfflineEditions,
  useOfflineBookTransfers,
} from './useAndroidOfflineBooks';

export function AndroidSuhufDownloadsRoute() {
  return (
    <WindowAppearanceContext.Provider
      value={{ ...suhufWindowAppearance, loadingIcon: suhufIdentity.icon }}
    >
      <DownloadsWindow />
    </WindowAppearanceContext.Provider>
  );
}

function DownloadsWindow() {
  const online = useOnline();
  const session = useAuth({ enabled: online });
  const user = session.error?.status === 401 ? undefined : session.user;
  const navigate = useNavigate();
  const client = useQueryClient();
  const toast = useToast();
  const { icon } = useSemanticColors();
  const editions = useAndroidOfflineEditions();
  const downloads = useOfflineBookTransfers();
  const workspace = useQuery(offlineWorkspaceQuery);
  const [search, setSearch] = useSearchParams();
  const requested = search.get('book');
  const [saving, setSaving] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [showToolbars, setShowToolbars] = useState(true);
  const audio = useRef<HTMLAudioElement>(null);
  const state = workspace.data;
  const books = (editions.data ?? []).map(({ source }) => ({
    value: source,
    label: offlineBookNames[source],
  }));
  const order = new Set([...protectedBooks, ...(state?.tabs ?? [])]);
  const tabs = Array.from(order).flatMap((tab) =>
    books.filter(({ value }) => value === tab)
  );
  const selected =
    tabs.find(({ value }) => value === state?.selected) ?? tabs[0];
  const edition = editions.data?.find(
    ({ source }) => source === selected?.value
  );
  const removableTab =
    selected && !protectedBooks.some((source) => source === selected.value)
      ? selected.value
      : undefined;
  const preparingBooks = protectedBooks.some((source) => {
    const transfer = downloads[source];
    return transfer && 'progress' in transfer;
  });

  function update(change: (current: OfflineWorkspace) => OfflineWorkspace) {
    const current = client.getQueryData(offlineWorkspaceQuery.queryKey);
    if (!current) return;
    const next = change(current);
    client.setQueryData(offlineWorkspaceQuery.queryKey, next);
    void writeOfflineWorkspace(next).catch(() =>
      toast({ title: 'Could not save your reading state', status: 'error' })
    );
  }

  function openBook(source: string) {
    if (!isOfflineBookSource(source)) return;
    update((current) => ({
      ...current,
      tabs: current.tabs.includes(source)
        ? current.tabs
        : [...current.tabs, source],
      selected: source,
    }));
  }

  const openRequested = useEffectEvent((source: string) => {
    openBook(source);
    const next = new URLSearchParams(search);
    next.delete('book');
    setSearch(next, { replace: true });
  });
  const requestedReady = books.some(({ value }) => value === requested);
  useEffect(() => {
    if (requested && requestedReady && workspace.isSuccess)
      openRequested(requested);
  }, [requested, requestedReady, workspace.isSuccess]);

  function minimize(closing: boolean) {
    audio.current?.pause();
    if (closing)
      toast({
        title: 'Offline Library stays available. Window minimized.',
        status: 'info',
      });
    void navigate(
      online ? (user ? getPreviousNonWindowPath() : '/login') : '/'
    );
  }

  async function retryBooks() {
    setSaving(true);
    const results = await Promise.allSettled(
      protectedBooks.map((source) => saveOfflineEdition(source))
    );
    await client.invalidateQueries({ queryKey: offlineEditionsKey });
    setSaving(false);
    if (results.some((result) => result.status === 'rejected')) {
      toast({
        title: 'Could not save both books. Try again when connected.',
        status: 'error',
      });
    }
  }

  async function playAyah(surah: number, ayah: number) {
    try {
      const player = audio.current;
      if (!player) return;
      const [first] = await client.fetchQuery(quranRecitationCatalog);
      if (!first) throw new Error('No Quran reciter is available');
      const recording = await client.fetchQuery(
        chapterRecitation(first.id, surah)
      );
      const timing = recording.timings.find((item) => item.ayah === ayah);
      if (!timing) throw new Error('No timing available');
      player.src = recording.audioUrl;
      player.currentTime = timing.startMs / 1000;
      await player.play();
    } catch {
      toast({ title: 'Could not play this ayah', status: 'error' });
    }
  }

  return (
    <Flex h="100dvh" direction="column" minW={0} overflow="hidden">
      {!maximized && (
        <WindowNavbar
          title="Offline Library"
          contentRef={null}
          onClose={() => minimize(true)}
          onMinimize={() => minimize(false)}
          local={{
            actions: edition && (
              <MaximizeReadingAction onClick={() => setMaximized(true)} />
            ),
            leading: !user && (
              <Tooltip content="Log in" variant="inverted">
                <chakra.a
                  asChild
                  aria-label="Log in"
                  data-window-header-control=""
                  color={icon.active}
                  css={windowTabActionStyles}
                  _hover={{ bg: icon.hover }}
                >
                  <Link
                    to="/login"
                    state={{ redirectUrl: androidSuhufDownloadsPath }}
                  >
                    <SignInIcon size={18} />
                  </Link>
                </chakra.a>
              </Tooltip>
            ),
            identity: (
              <Flex align="center" gap={2}>
                <suhufIdentity.icon dimensions={22} />
                <Text fontWeight="semibold">Offline Library</Text>
              </Flex>
            ),
          }}
        />
      )}
      <audio ref={audio} />
      <Flex flex={1} minH={0} minW={0} direction="column">
        {workspace.isPending || editions.isPending ? (
          <Loader role="status" aria-label="Loading Offline Library" />
        ) : workspace.isError || editions.isError ? (
          <SomethingWentWrong
            onRetry={() => {
              void workspace.refetch();
              void editions.refetch();
            }}
          />
        ) : (
          <OfflineLibrary
            books={books}
            tabs={tabs}
            selected={selected?.value ?? ''}
            onOpen={openBook}
            onClose={
              removableTab
                ? () =>
                    update((current) => closeOfflineTab(current, removableTab))
                : undefined
            }
            onRestore={
              maximized
                ? () => {
                    setShowToolbars(true);
                    setMaximized(false);
                  }
                : undefined
            }
            showToolbars={showToolbars}
            onToggleToolbars={() => setShowToolbars((visible) => !visible)}
            empty={
              !books.length && preparingBooks ? (
                <Loader
                  role="status"
                  aria-label="Saving the Quran and translation"
                />
              ) : (
                <Stack
                  flex={1}
                  justify="center"
                  align="center"
                  p={4}
                  textAlign="center"
                >
                  {!books.length && (
                    <Text>
                      {online
                        ? 'The Quran and English translation are prepared when you’re online.'
                        : 'Connect to the internet once to save the Quran and English translation.'}
                    </Text>
                  )}
                  {books.some(({ value }) => value === 'indopak') && (
                    <Button size="sm" onClick={() => openBook('indopak')}>
                      Open Quran
                    </Button>
                  )}
                  {!books.length && online && (
                    <Button
                      size="sm"
                      loading={saving}
                      onClick={() => void retryBooks()}
                    >
                      Save books
                    </Button>
                  )}
                  {online && (
                    <Button asChild variant="ghost" size="sm">
                      <Link to="/library/books">Browse Library</Link>
                    </Button>
                  )}
                </Stack>
              )
            }
          >
            {edition && (
              <OfflineBookReader
                key={`${edition.source}:${edition.copy}`}
                source={edition.source}
                title={offlineBookNames[edition.source]}
                surahs={edition.surahs}
                reader={{
                  key: `offline:${edition.copy}`,
                  read: (_source, params) =>
                    readOfflinePassages(edition, params),
                }}
                settings={state?.settings[edition.source] ?? {}}
                showToolbars={showToolbars}
                onChange={(patch) =>
                  update((current) => ({
                    ...current,
                    settings: {
                      ...current.settings,
                      [edition.source]: {
                        ...current.settings[edition.source],
                        ...patch,
                      },
                    },
                  }))
                }
                onPlay={
                  online && user && edition.source === 'indopak'
                    ? (surah, ayah) => {
                        void playAyah(surah, ayah);
                      }
                    : undefined
                }
              />
            )}
          </OfflineLibrary>
        )}
      </Flex>
    </Flex>
  );
}
