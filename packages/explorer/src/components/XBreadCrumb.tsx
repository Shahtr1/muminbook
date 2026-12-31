import { Tooltip } from '@muminbook/web/ui/tooltip';
import { explorerScrollbarClassName } from './scrollbar/ExplorerScrollbar';
import { Breadcrumb, Flex, IconButton, Text } from '@chakra-ui/react';
import {
  ArrowBackIcon,
  ArrowForwardIcon,
  ArrowUpIcon,
  ChevronRightIcon,
} from '@muminbook/web/ui/icons/chakraIcons';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import {
  Link,
  useLocation,
  useNavigate,
  useOutletContext,
} from 'react-router-dom';
import type { useExplorerHistory } from '../routing/hooks/useExplorerHistory';
import { useExplorerRoutes } from '../routing/hooks/useExplorerRoutes';

export function XBreadCrumb() {
  const { explorerPath, getResourcePath } = useExplorerRoutes();
  const location = useLocation();
  const navigate = useNavigate();
  const { canGoBack, canGoForward, move } =
    useOutletContext<ReturnType<typeof useExplorerHistory>>();
  const { surface, border } = useSemanticColors();
  const segments = getResourcePath(location.pathname)
    .split('/')
    .filter(Boolean);
  const originalPath: string | undefined = location.state?.originalPath;
  const inBin = segments[0] === 'trash';
  const parent = segments.slice(0, -1);
  const getState = (depth: number) =>
    inBin && originalPath && depth > 1
      ? { originalPath: originalPath.split('/').slice(0, depth).join('/') }
      : undefined;

  return (
    <Flex align="center" flex="1" minW={0} gap={{ base: 1, lg: 3 }}>
      <Flex align="center">
        <Tooltip content="Back">
          <IconButton
            size="xs"
            variant="ghost"
            aria-label="Back"
            disabled={!canGoBack}
            onClick={() => move(-1)}
          >
            <ArrowBackIcon />
          </IconButton>
        </Tooltip>
        <Tooltip content="Forward">
          <IconButton
            size="xs"
            variant="ghost"
            aria-label="Forward"
            disabled={!canGoForward}
            onClick={() => move(1)}
          >
            <ArrowForwardIcon />
          </IconButton>
        </Tooltip>
        <Tooltip content="Up">
          <IconButton
            size="xs"
            variant="ghost"
            aria-label="Up"
            disabled={!parent.length}
            onClick={() =>
              navigate(explorerPath(parent.join('/')), {
                state: getState(parent.length),
              })
            }
          >
            <ArrowUpIcon />
          </IconButton>
        </Tooltip>
      </Flex>
      <Breadcrumb.Root
        aria-label="Location"
        className={explorerScrollbarClassName}
        flex="1"
        minW={0}
        display="flex"
        alignItems="center"
        h="34px"
        bg={surface.content}
        borderWidth="1px"
        borderColor={border.light}
        rounded="md"
        px={2}
        overflowX="auto"
      >
        <Breadcrumb.List
          gap={1}
          flexWrap="nowrap"
          whiteSpace="nowrap"
          fontSize="inherit"
        >
          {segments.map((segment, index) => {
            const depth = index + 1;
            const isLast = depth === segments.length;
            const path = explorerPath(segments.slice(0, depth).join('/'));
            const label =
              index === 0
                ? inBin
                  ? 'Recycle Bin'
                  : 'My Files'
                : decodeURIComponent(segment);

            return (
              <Breadcrumb.Item key={path} gap={1}>
                {index > 0 && (
                  <Breadcrumb.Separator as="span">
                    <ChevronRightIcon />
                  </Breadcrumb.Separator>
                )}
                {index === 0 && !inBin && <FolderSVG dimensions="16px" />}
                {isLast ? (
                  <Breadcrumb.CurrentLink fontWeight="semibold">
                    <Text truncate>{label}</Text>
                  </Breadcrumb.CurrentLink>
                ) : (
                  <Breadcrumb.Link asChild>
                    <Link to={path} state={getState(depth)}>
                      {label}
                    </Link>
                  </Breadcrumb.Link>
                )}
              </Breadcrumb.Item>
            );
          })}
        </Breadcrumb.List>
      </Breadcrumb.Root>
    </Flex>
  );
}
