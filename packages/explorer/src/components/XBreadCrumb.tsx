import { useExplorerRoutes } from '../hooks/useExplorerRoutes';
import { Breadcrumb, Flex, Icon, Text } from '@chakra-ui/react';
import {
  ArrowBackIcon,
  ArrowForwardIcon,
  ArrowUpIcon,
  ChevronRightIcon,
} from '@muminbook/web/ui/icons/chakraIcons';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GoListUnordered } from 'react-icons/go';
import { useEffect, useRef, useState } from 'react';

const labelMap = {
  library: { label: 'Library', icon: GoListUnordered },
  'my-files': { label: 'My Files' },
  trash: { label: 'Trash' },
};

export const XBreadCrumb = () => {
  const { explorerPath, getResourcePath } = useExplorerRoutes();
  const location = useLocation();
  const navigate = useNavigate();
  const originalPath = location.state?.originalPath;

  const isTrashView = location.pathname.startsWith(explorerPath('trash'));

  const isFolderView =
    location.pathname.startsWith(explorerPath('my-files')) || isTrashView;

  const segments = [
    'library',
    ...getResourcePath(location.pathname).split('/').filter(Boolean),
  ];

  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const forwardRef = useRef<string[]>([]);

  useEffect(() => {
    setCanGoBack(window.history.length > 1);
  }, [location]);

  const handleBack = () => {
    forwardRef.current.push(location.pathname);
    setCanGoForward(true);
    navigate(-1);
  };

  const handleForward = () => {
    const nextPath = forwardRef.current.pop();
    if (nextPath) {
      navigate(nextPath);
    }
    if (forwardRef.current.length === 0) {
      setCanGoForward(false);
    }
  };

  const goUp = () => {
    if (segments.length > 1) {
      const newSegments = segments.slice(1, -1);
      navigate(explorerPath(newSegments.join('/')));
    } else {
      navigate(explorerPath('books'));
    }
  };

  const canGoUp = segments.length > 1;

  // Create breadcrumb items
  const breadcrumbItems = segments.map((segment, index) => {
    const pathSegments = segments.slice(1, index + 1);
    const basePath = explorerPath(pathSegments.join('/'));

    let partialOriginalPath;
    if (isTrashView && originalPath && index > 1) {
      const originalPathSegments = originalPath.split('/');
      const depthAfterTrash = index - 1;
      partialOriginalPath = originalPathSegments
        .slice(0, depthAfterTrash + 1)
        .join('/');
    }

    const section = index < 2 ? labelMap[segment] : undefined;
    const label = section?.label || decodeURIComponent(segment);

    const SegmentIcon = section?.icon;

    const isLast = index === segments.length - 1;

    return {
      label,
      SegmentIcon,
      path: basePath,
      state: partialOriginalPath
        ? { originalPath: partialOriginalPath }
        : undefined,
      isLast,
    };
  });

  return (
    <Flex align="center" gap={3}>
      {/* Navigation Buttons */}
      {isFolderView && (
        <Flex gap={1} align="center">
          <Icon
            boxSize={4}
            color="brand.500"
            cursor={canGoBack ? 'pointer' : 'not-allowed'}
            opacity={canGoBack ? 1 : 0.4}
            asChild
          >
            <ArrowBackIcon onClick={canGoBack ? handleBack : undefined} />
          </Icon>
          <Icon
            boxSize={4}
            color="brand.500"
            cursor={canGoForward ? 'pointer' : 'not-allowed'}
            opacity={canGoForward ? 1 : 0.4}
            asChild
          >
            <ArrowForwardIcon
              onClick={canGoForward ? handleForward : undefined}
            />
          </Icon>
          <Icon
            boxSize={4}
            color="brand.500"
            cursor={canGoUp ? 'pointer' : 'not-allowed'}
            opacity={canGoUp ? 1 : 0.4}
            asChild
          >
            <ArrowUpIcon onClick={canGoUp ? goUp : undefined} />
          </Icon>
        </Flex>
      )}

      {/* Breadcrumb Navigation */}
      <Breadcrumb.Root
        fontWeight="medium"
        fontSize={{ base: 'text12', sm: 'text13' }}
        overflowX="auto"
        pr={2}
        css={{
          '&::-webkit-scrollbar': { display: 'none' },
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        <Breadcrumb.List
          gap="5px"
          flexWrap="nowrap"
          fontSize="inherit"
          lineHeight={1.5}
        >
          {breadcrumbItems.map(
            ({ path, state, label, SegmentIcon, isLast }) => (
              <Breadcrumb.Item key={path}>
                <Breadcrumb.Link
                  asChild
                  color="brand.500"
                  fontWeight="semibold"
                >
                  <Link
                    to={path}
                    state={state}
                    aria-current={isLast ? 'page' : undefined}
                  >
                    <Flex align="center" gap={1} lineHeight="1">
                      {SegmentIcon && (
                        <Icon
                          boxSize="14px"
                          transform="translateY(-1px)"
                          strokeWidth={1.5}
                          asChild
                        >
                          <SegmentIcon />
                        </Icon>
                      )}
                      <Text
                        color="brand.500"
                        maxW="120px"
                        truncate
                        lineHeight="1"
                      >
                        {label}
                      </Text>
                    </Flex>
                  </Link>
                </Breadcrumb.Link>
                {!isLast && (
                  <Breadcrumb.Separator as="span" ml="5px" color="brand.500">
                    <ChevronRightIcon transform="translateY(-1px)" />
                  </Breadcrumb.Separator>
                )}
              </Breadcrumb.Item>
            )
          )}
        </Breadcrumb.List>
      </Breadcrumb.Root>
    </Flex>
  );
};
