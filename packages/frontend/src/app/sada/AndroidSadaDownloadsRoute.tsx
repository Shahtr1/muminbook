import { Button, Flex, IconButton, Text } from '@chakra-ui/react';
import {
  sadaIdentity,
  sadaWindowAppearance,
  SadaPlaybackProvider,
  SadaWindow,
} from '@muminbook/sada';
import { Loader } from '@muminbook/web/ui/Loader';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { ModalProvider } from '@muminbook/web/ui/modals/ModalProvider';
import { useState } from 'react';
import { IoCloseOutline } from 'react-icons/io5';
import { Link } from 'react-router-dom';
import useAuth from '@/features/auth/useAuth';
import { DarkModeToggle } from '../platform/DarkModeToggle';
import { useOnline } from '../platform/useOnline';
import { androidPlayback } from './androidPlayback';
import {
  androidSadaPlaybackProfile,
  androidSavedAudio,
  offlinePlayback,
} from './androidDownloads';
import { useAndroidSadaDownloads } from './useAndroidSadaDownloads';
import { sadaRoute } from './sadaPaths';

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
  const session = useAuth({ enabled: online });
  const user = session.error?.status === 401 ? undefined : session.user;
  const { downloads, status } = useAndroidSadaDownloads(false, true);
  const [nowPlaying, setNowPlaying] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  if (!downloads) return null;
  return (
    <Flex h="100dvh" direction="column" minW={0} overflow="hidden">
      <Flex
        as="header"
        align="center"
        gap={2}
        css={sadaWindowAppearance.header.styles}
      >
        {!user && (
          <Button size="sm" variant="ghost" asChild>
            <Link to="/login" state={{ redirectUrl: sadaRoute }}>
              Log in
            </Link>
          </Button>
        )}
        <Flex flex="1" align="center" justify="center" gap={2}>
          <sadaIdentity.icon dimensions={22} />
          <Text fontWeight="semibold">{sadaIdentity.name}</Text>
        </Flex>
        <DarkModeToggle variant="window" height="36px" />
        <IconButton aria-label="Close window" variant="ghost" size="sm" asChild>
          <Link to={user ? '/' : '/login'}>
            <IoCloseOutline />
          </Link>
        </IconButton>
      </Flex>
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
