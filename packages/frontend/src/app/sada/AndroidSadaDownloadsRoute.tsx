import { chakra, Flex, Text } from '@chakra-ui/react';
import {
  sadaIdentity,
  SadaOnlineAccess,
  SadaPlaybackSession,
  sadaPlaybackSessionId,
  sadaWindowAppearance,
  SadaWindow,
} from '@muminbook/sada';
import { Loader } from '@muminbook/web/ui/Loader';
import { suhufWindowAppearance } from '@muminbook/suhuf';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { windowTabActionStyles } from '@muminbook/web/ui/theme/WindowTabAppearance';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { ModalProvider } from '@muminbook/web/ui/modals/ModalProvider';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useAuth from '@/features/auth/useAuth';
import {
  isWaitingForBackend,
  subscribeToBackend,
} from '@/lib/api/backendConnection';
import { SignInIcon } from '../icons/SignInIcon';
import { WindowNavbar } from '../navigation/WindowNavbar';
import { useOnline } from '../platform/useOnline';
import { useAndroidSadaDownloads } from './useAndroidSadaDownloads';
import { sadaRoute } from './sadaPaths';
import { useSadaWidgetResume } from './hooks/useSadaWidgetResume';
import {
  loadAndroidSadaText,
  useOfflineSadaEditionKey,
} from './androidSadaText';

export function AndroidSadaDownloadsRoute() {
  return (
    <WindowAppearanceContext.Provider value={sadaWindowAppearance}>
      <ModalProvider>
        <DownloadsWindow />
      </ModalProvider>
    </WindowAppearanceContext.Provider>
  );
}

function DownloadsWindow() {
  const online = useOnline();
  const [search] = useSearchParams();
  const waitingForBackend = useSyncExternalStore(
    subscribeToBackend,
    isWaitingForBackend
  );
  const client = useQueryClient();
  const offlineEditionKey = useOfflineSadaEditionKey();
  const session = useAuth({
    enabled: online,
    refetchOnMount: search.get('entry') === 'widget' ? 'always' : true,
    refetchOnReconnect: 'always',
  });
  const guest = session.error?.status === 401;
  const user = guest ? undefined : session.user;
  const access =
    !online || session.isPaused
      ? 'offline'
      : session.isFetching || session.isPending
        ? waitingForBackend
          ? 'starting'
          : 'checking'
        : session.isError && !guest
          ? 'unavailable'
          : user
            ? 'ready'
            : 'guest';
  const { downloads, status } = useAndroidSadaDownloads(false, true);
  const [nowPlaying, setNowPlaying] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [playbackSession, setPlaybackSession] = useState(sadaPlaybackSessionId);
  const onWidgetPlay = useCallback((sessionId: string) => {
    setPlaybackSession(sessionId);
    setNowPlaying(true);
    setListOpen(false);
  }, []);
  useSadaWidgetResume({
    access,
    status,
    downloadsPending: !downloads || downloads.pending,
    onPlay: onWidgetPlay,
  });
  const navigate = useNavigate();
  const { icon } = useSemanticColors();
  if (!downloads) return null;
  return (
    <Flex h="100dvh" direction="column" minW={0} overflow="hidden">
      <WindowAppearanceContext.Provider
        value={{
          ...suhufWindowAppearance,
          header: {
            ...suhufWindowAppearance.header,
            appearanceToggleColor: icon.active,
          },
        }}
      >
        <WindowNavbar
          title="Sada Downloads"
          contentRef={null}
          onClose={() => void navigate(user ? '/' : '/login')}
          local={{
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
                  <Link to="/login" state={{ redirectUrl: sadaRoute }}>
                    <SignInIcon size={18} />
                  </Link>
                </chakra.a>
              </Tooltip>
            ),
            identity: (
              <Flex align="center" gap={2}>
                <sadaIdentity.icon dimensions={22} />
                <Text fontWeight="semibold">Downloads</Text>
              </Flex>
            ),
          }}
        />
      </WindowAppearanceContext.Provider>
      <SadaOnlineAccess
        status={access}
        onOpen={() => void navigate(sadaRoute)}
        onRetry={() => void session.refetch()}
      />
      <Flex flex={1} minH={0} minW={0} direction="column">
        {downloads.pending ? (
          <Loader role="status" aria-label="Loading Sada" />
        ) : (
          <SadaPlaybackSession id={playbackSession}>
            <SadaWindow
              downloads={downloads}
              downloadsOnly
              allowOnlineText={online && Boolean(user)}
              offlineEditionKey={offlineEditionKey}
              offlineText={(set, surah) =>
                loadAndroidSadaText(client, online && Boolean(user), set, surah)
              }
              catalog={downloads.entries.flatMap(({ ready }) => ready)}
              nowPlaying={nowPlaying}
              listOpen={listOpen}
              onViewChange={setNowPlaying}
              onListChange={setListOpen}
            />
          </SadaPlaybackSession>
        )}
      </Flex>
    </Flex>
  );
}
