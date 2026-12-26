import { Button, chakra, Flex, Text } from '@chakra-ui/react';
import {
  sadaIdentity,
  sadaWindowAppearance,
  SadaPlaybackProvider,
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
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '@/features/auth/useAuth';
import { SignInIcon } from '../icons/SignInIcon';
import { WindowNavbar } from '../navigation/WindowNavbar';
import { useOnline } from '../platform/useOnline';
import { androidPlayback } from './androidPlayback';
import {
  androidSadaPlaybackProfile,
  androidSavedAudio,
  offlinePlayback,
} from './androidDownloads';
import { useAndroidSadaDownloads } from './useAndroidSadaDownloads';
import { sadaRoute } from './sadaPaths';
import { loadAndroidSadaText } from './androidSadaText';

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
  const client = useQueryClient();
  const session = useAuth({ enabled: online });
  const user = session.error?.status === 401 ? undefined : session.user;
  const { downloads, status } = useAndroidSadaDownloads(false, true);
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
          title={sadaIdentity.name}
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
                <Text fontWeight="semibold">{sadaIdentity.name}</Text>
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
          <SadaPlaybackProvider
            accountId={androidSadaPlaybackProfile}
            systemPlayback={androidPlayback}
            resolveAudio={async (track) => {
              const url = androidSavedAudio(status[track.id]);
              if (!url)
                throw new Error('This recitation is no longer downloaded');
              return url;
            }}
            preparePlayback={(state) => offlinePlayback(state, status)}
          >
            <SadaWindow
              downloads={downloads}
              downloadsOnly
              offlineText={(set, surah) =>
                loadAndroidSadaText(client, online && Boolean(user), set, surah)
              }
              catalog={downloads.entries.flatMap(({ ready }) => ready)}
              nowPlaying={nowPlaying}
              listOpen={listOpen}
              onViewChange={setNowPlaying}
              onListChange={setListOpen}
            />
          </SadaPlaybackProvider>
        )}
      </Flex>
    </Flex>
  );
}
