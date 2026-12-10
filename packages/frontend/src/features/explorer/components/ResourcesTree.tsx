import { Box, Collapsible, Flex, Icon, Skeleton, Text } from '@chakra-ui/react';

import { Tooltip } from '@/components/ui/tooltip';
import { ChevronDownIcon, ChevronRightIcon } from '@/ui/icons/chakraIcons';
import { useEffect, useState } from 'react';
import { useResources } from '@/features/explorer/hooks/useResources';
import { FolderSVG } from '@/ui/icons/FolderSVG';
import { FileSVG } from '@/ui/icons/FileSVG';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

const TreeNode = ({
  path,
  name,
  level = 0,
  activePath,
  onSelect,
  showFiles = true,
  windowMode = false,
}) => {
  const { text } = useSemanticColors();
  const defaultTextColor = text.primary;
  const [isExpanded, setIsExpanded] = useState(false);
  const [shouldFetch, setShouldFetch] = useState(path === 'my-files');

  const isActive = activePath === path;
  const isInActivePath =
    activePath === path || activePath?.startsWith(`${path}/`);

  useEffect(() => {
    if (isInActivePath) {
      setIsExpanded(true);
      setShouldFetch(true);
    }
  }, [activePath]);

  const { resources, isPending } = useResources(shouldFetch ? path : null);

  const toggle = () => {
    const nextExpanded = !isExpanded;
    setIsExpanded(nextExpanded);
    if (nextExpanded) {
      setShouldFetch(true);
    }
  };

  const showLoadingLabel = shouldFetch && isPending;

  return (
    <Box pl={level * 2}>
      <Flex
        data-testid="resource-tree-node"
        data-path={path}
        align="center"
        p={1}
        cursor="pointer"
        onClick={onSelect ? () => onSelect(path) : toggle}
        borderRadius="sm"
        role="group"
      >
        <Icon
          mr={2}
          fontSize="text12"
          color={defaultTextColor}
          as={isExpanded ? ChevronDownIcon : ChevronRightIcon}
          onClick={(e) => {
            e.stopPropagation();
            toggle();
          }}
        />
        {showLoadingLabel ? (
          <Skeleton
            height="16px"
            width="100%"
            css={{
              '--start-color': 'gray.300',
              '--end-color': 'gray.100',
            }}
          />
        ) : (
          <Flex align="center" gap="5px" overflow="hidden">
            <FolderSVG dimensions={windowMode ? '12px' : '15px'} />
            <Tooltip
              content={decodeURIComponent(name)}
              showArrow={!windowMode}
              variant={windowMode ? 'inverted' : undefined}
              positioning={{
                placement: 'right-end',
              }}
            >
              <Text
                whiteSpace="nowrap"
                fontSize={windowMode ? 'text12' : 'text13'}
                _groupHover={{ color: isActive ? 'brand.500' : 'brand.600' }}
                color={isActive ? 'brand.500' : defaultTextColor}
              >
                {decodeURIComponent(name)}
              </Text>
            </Tooltip>
          </Flex>
        )}
      </Flex>

      <Collapsible.Root open={isExpanded}>
        <Collapsible.Content>
          {!isPending &&
            resources?.map((res) => {
              const resPath = `${path}/${encodeURIComponent(res.name)}`.replace(
                /\/+/g,
                '/'
              );

              if (res.type === 'folder') {
                if (res.empty && res.name === 'lost+found') {
                  return null;
                }

                return (
                  <TreeNode
                    key={res.name}
                    path={resPath}
                    name={res.name}
                    level={level + 1}
                    activePath={activePath}
                    onSelect={onSelect}
                    showFiles={showFiles}
                    windowMode={windowMode}
                  />
                );
              }

              if (showFiles)
                // Render files
                return (
                  <Box key={res.name} pl={(level + 1) * 2}>
                    <Flex
                      align="center"
                      p={1}
                      cursor="pointer"
                      gap="5px"
                      onClick={() => {
                        // TODO: handle file click (intentionally left empty)
                      }}
                      borderRadius="sm"
                      role="group"
                    >
                      <FileSVG
                        dimensions={windowMode ? '13px' : '15px'}
                        activeColor="brand.500"
                      />

                      <Tooltip
                        content={res.name}
                        showArrow={!windowMode}
                        variant={windowMode ? 'inverted' : undefined}
                        positioning={{
                          placement: 'right-end',
                        }}
                      >
                        <Text
                          fontSize={windowMode ? 'text12' : 'text13'}
                          whiteSpace="nowrap"
                          _groupHover={{ color: 'brand.600' }}
                        >
                          {res.name}
                        </Text>
                      </Tooltip>
                    </Flex>
                  </Box>
                );
            })}
        </Collapsible.Content>
      </Collapsible.Root>
    </Box>
  );
};

export const ResourcesTree = ({
  rootPath = 'my-files',
  activePath,
  onSelect,
  showFiles = true,
  windowMode = false,
}: {
  rootPath?: string;
  activePath?: string;
  onSelect?: (path: string) => void;
  showFiles?: boolean;
  windowMode?: boolean;
}) => {
  return (
    <TreeNode
      path={rootPath}
      name="My Files"
      level={0}
      activePath={activePath}
      onSelect={onSelect}
      showFiles={showFiles}
      windowMode={windowMode}
    />
  );
};
