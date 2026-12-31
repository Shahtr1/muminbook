import { chakra, Flex, Text } from '@chakra-ui/react';
import { sadaIdentity, SadaPlaybackSession, SadaWindow } from '@muminbook/sada';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { windowTabActionStyles } from '@muminbook/web/ui/theme/WindowTabAppearance';
import {
  WindowAppearanceContext,
  type WindowAppearance,
} from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { SignInIcon } from '../../../icons/SignInIcon';
import { WindowNavbar } from '../../../navigation/WindowNavbar';
import { sadaRoute } from '../sadaPaths';
import { useSadaDownloadsWindow } from '../hooks/useSadaDownloadsWindow';
import {
  loadAndroidSadaText,
  useOfflineSadaEditionKey,
} from '../androidSadaText';

export function SadaDownloadsWindow({
  headerAppearance,
}: {
  headerAppearance: WindowAppearance;
}) {
  const client = useQueryClient();
  const offlineEditionKey = useOfflineSadaEditionKey();
  const {
    online,
    user,
    access,
    retrySession,
    downloads,
    nowPlaying,
    setNowPlaying,
    listOpen,
    setListOpen,
    playbackSession,
  } = useSadaDownloadsWindow();
  const navigate = useNavigate();
  const { icon } = useSemanticColors();
  if (!downloads) return null;
  return (
    <Flex h="100dvh" direction="column" minW={0} overflow="hidden">
      <WindowAppearanceContext.Provider
        value={{
          ...headerAppearance,
          header: {
            ...headerAppearance.header,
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
                  <Link to="/login">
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
      <SadaPlaybackSession id={playbackSession}>
        <SadaWindow
          downloads={downloads}
          downloadsOnly
          onlineAccess={{
            status: access,
            onOpen: () => void navigate(sadaRoute),
            onRetry: () => void retrySession(),
          }}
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
    </Flex>
  );
}
