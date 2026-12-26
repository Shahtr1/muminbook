import { Button, chakra, Flex, Text } from '@chakra-ui/react';
import {
  sadaIdentity,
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
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import useAuth from '@/features/auth/useAuth';
import { SignInIcon } from '../icons/SignInIcon';
import { WindowNavbar } from '../navigation/WindowNavbar';
import { useOnline } from '../platform/useOnline';
import { useAndroidSadaDownloads } from './useAndroidSadaDownloads';
import { androidSadaDownloadsPath, sadaRoute } from './sadaPaths';
import {
  loadAndroidSadaText,
  useOfflineSadaEditionKey,
} from './androidSadaText';

export function AndroidSadaDownloadsRoute() {
  const [search] = useSearchParams();
  return (
    <WindowAppearanceContext.Provider value={sadaWindowAppearance}>
      <ModalProvider>
        {search.get('entry') === 'widget' ? (
          <WidgetLaunch />
        ) : (
          <DownloadsWindow />
        )}
      </ModalProvider>
    </WindowAppearanceContext.Provider>
  );
}

function WidgetLaunch() {
  const online = useOnline();
  const session = useAuth({ enabled: online, refetchOnMount: 'always' });
  if (
    online &&
    (session.isFetching || (session.isPending && !session.isPaused))
  )
    return <Loader role="status" aria-label="Loading Sada" height="100dvh" />;

  return (
    <Navigate
      to={
        online && session.user && !session.isError && !session.isPaused
          ? sadaRoute
          : androidSadaDownloadsPath
      }
      replace
    />
  );
}

function DownloadsWindow() {
  const online = useOnline();
  const client = useQueryClient();
  const offlineEditionKey = useOfflineSadaEditionKey();
  const session = useAuth({ enabled: online });
  const user = session.error?.status === 401 ? undefined : session.user;
  const { downloads } = useAndroidSadaDownloads(false, true);
  const [nowPlaying, setNowPlaying] = useState(false);
  const [listOpen, setListOpen] = useState(false);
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
              <Tooltip content="Log in" variant="inverted">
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
      {user && online && (
        <Button size="sm" variant="ghost" alignSelf="center" asChild>
          <Link to={sadaRoute}>Open Sada online</Link>
        </Button>
      )}
      <Flex flex={1} minH={0} minW={0} direction="column">
        {downloads.pending ? (
          <Loader role="status" aria-label="Loading Sada" />
        ) : (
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
        )}
      </Flex>
    </Flex>
  );
}
