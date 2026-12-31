import { Button, chakra, Flex, Stack, Text } from '@chakra-ui/react';
import {
  MaximizeReadingAction,
  OfflineBookReader,
  OfflineLibrary,
  offlineSuhufTitle,
  suhufIdentity,
} from '@muminbook/suhuf';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { windowTabActionStyles } from '@muminbook/web/ui/theme/WindowTabAppearance';
import { useToast } from '@muminbook/web/ui/toast/toast';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '@/features/auth/useAuth';
import { SignInIcon } from '../../../icons/SignInIcon';
import { WindowNavbar } from '../../../navigation/WindowNavbar';
import { getPreviousNonWindowPath } from '../../../navigation/updateNavigationPath';
import { useOnline } from '../../../platform/useOnline';
import { offlineBookNames, readOfflinePassages } from '../androidOfflineBooks';
import { useOfflineAyahPlayback } from '../hooks/useOfflineAyahPlayback';
import { useSuhufOfflineWorkspace } from '../hooks/useSuhufOfflineWorkspace';

export function SuhufOfflineWindow() {
  const online = useOnline();
  const session = useAuth({ enabled: online });
  const user = session.error?.status === 401 ? undefined : session.user;
  const navigate = useNavigate();
  const toast = useToast();
  const { icon } = useSemanticColors();
  const {
    books,
    tabs,
    selected,
    edition,
    state,
    preparingBooks,
    saving,
    openBook,
    update,
    retryBooks,
    workspace,
    editions,
  } = useSuhufOfflineWorkspace();
  const { audio, playAyah } = useOfflineAyahPlayback();
  const [maximized, setMaximized] = useState(false);
  const [showToolbars, setShowToolbars] = useState(true);

  function minimize(closing: boolean) {
    audio.current?.pause();
    if (closing)
      toast({
        title: 'Suhuf stays available offline. Window minimized.',
        status: 'info',
      });
    void navigate(
      online ? (user ? getPreviousNonWindowPath() : '/login') : '/'
    );
  }

  return (
    <Flex h="100dvh" direction="column" minW={0} overflow="hidden">
      {!maximized && (
        <WindowNavbar
          title={offlineSuhufTitle}
          contentRef={null}
          onClose={() => minimize(true)}
          onMinimize={() => minimize(false)}
          local={{
            actions: edition && (
              <MaximizeReadingAction
                onClick={() => {
                  setShowToolbars(false);
                  setMaximized(true);
                }}
              />
            ),
            leading: !user && (
              <Tooltip content="Log in">
                <chakra.a
                  asChild
                  aria-label="Log in"
                  data-window-header-control=""
                  color={icon.active}
                  css={windowTabActionStyles}
                  _hover={{ bg: icon.hover }}
                >
                  <Link to="/login">
                    <SignInIcon size={18} />
                  </Link>
                </chakra.a>
              </Tooltip>
            ),
            identity: (
              <Flex align="center" gap={2}>
                <suhufIdentity.icon dimensions={22} />
                <Text fontWeight="semibold">{offlineSuhufTitle}</Text>
              </Flex>
            ),
          }}
        />
      )}
      <audio ref={audio} />
      <Flex flex={1} minH={0} minW={0} direction="column">
        {workspace.isPending || editions.isPending ? (
          <Loader role="status" aria-label="Loading Offline Suhuf" />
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
