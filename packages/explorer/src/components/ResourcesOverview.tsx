import { Flex, IconButton, Text } from '@chakra-ui/react';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { Link } from 'react-router-dom';
import { BsPinAngleFill } from 'react-icons/bs';
import { useExplorerRoutes } from '../hooks/useExplorerRoutes';
import { useTogglePinResource } from '../hooks/useTogglePinResource';
import type { Resource } from '../types';

export function ResourcesOverview({
  pinned,
  activePath,
  onNavigate,
}: {
  pinned: Resource[];
  activePath: string;
  onNavigate: () => void;
}) {
  const { explorerPath } = useExplorerRoutes();
  const { mutate: togglePin } = useTogglePinResource();
  const { state, surface } = useSemanticColors();

  if (!pinned.length) return null;

  return (
    <Flex direction="column" gap={1} mb={2}>
      <Text px={3} fontSize="xs" fontWeight="semibold">
        Pinned
      </Text>
      {pinned.map((item) => {
        const active = activePath === item.path;
        return (
          <Flex
            key={item._id}
            align="center"
            rounded="sm"
            bg={active ? surface.subtle : undefined}
            _hover={{ bg: state.hoverSurface }}
          >
            <Flex
              asChild
              flex="1"
              minW={0}
              align="center"
              gap={2}
              pl={3}
              py={2}
            >
              <Link
                to={explorerPath(
                  item.path.split('/').map(encodeURIComponent).join('/')
                )}
                aria-current={active ? 'location' : undefined}
                onClick={onNavigate}
              >
                <FolderSVG dimensions="16px" />
                <Text truncate>{item.name}</Text>
              </Link>
            </Flex>
            <IconButton
              size="xs"
              variant="ghost"
              aria-label={`Unpin ${item.name}`}
              onClick={() => togglePin({ id: item._id, pinned: true })}
            >
              <BsPinAngleFill />
            </IconButton>
          </Flex>
        );
      })}
    </Flex>
  );
}
