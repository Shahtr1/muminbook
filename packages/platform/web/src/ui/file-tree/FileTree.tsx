import {
  Box,
  chakra,
  Collapsible,
  Flex,
  Icon,
  Skeleton,
  Text,
  type FlexProps,
} from '@chakra-ui/react';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { Tooltip } from '../tooltip';
import type { Resource } from '../../files/types';
import { ChevronDownIcon, ChevronRightIcon } from '../icons/chakraIcons';
import { FileSVG } from '../icons/FileSVG';
import { FolderSVG } from '../icons/FolderSVG';
import { useSemanticColors } from '../theme/hooks/useSemanticColors';

export interface FileTreeAppearance {
  folderIconSize?: string;
  fileIconSize?: string;
  labelSize?: string;
  tooltipVariant?: 'inverted';
  showTooltipArrow?: boolean;
  row?: Pick<FlexProps, 'p' | 'bg' | 'borderRadius' | '_hover'>;
  activeColor?: string;
  hoverColor?: string;
}

interface FileTreeProps {
  rootPath?: string;
  activePath?: string;
  activeFileId?: string;
  onSelectFolder?: (path: string) => void;
  onSelectFile?: (file: Resource) => void;
  showFiles?: boolean;
  appearance?: FileTreeAppearance;
  FolderContents: ComponentType<FileTreeFolderContentsProps>;
}

export interface FileTreeFolderContentsProps {
  path: string | null;
  children: (state: {
    resources: Resource[];
    isPending?: boolean;
    isError?: boolean;
  }) => ReactNode;
}

interface FolderNodeProps extends Omit<FileTreeProps, 'rootPath'> {
  path: string;
  name: string;
  level: number;
}

const controlStyles = {
  _focusVisible: { outline: '2px solid', outlineColor: 'brand.500' },
} as const;

function FolderNode({
  path,
  name,
  level,
  activePath,
  activeFileId,
  onSelectFolder,
  onSelectFile,
  showFiles,
  appearance,
  FolderContents,
}: FolderNodeProps) {
  const { text } = useSemanticColors();
  const isActive = activePath === path;
  const containsActivePath = isActive || activePath?.startsWith(`${path}/`);
  const [isExpanded, setIsExpanded] = useState(Boolean(containsActivePath));
  const [hasExpanded, setHasExpanded] = useState(false);
  const shouldFetch = level === 0 || hasExpanded || isExpanded;

  useEffect(() => {
    if (containsActivePath) {
      setIsExpanded(true);
      setHasExpanded(true);
    }
  }, [activePath, containsActivePath]);

  const toggle = () => {
    setIsExpanded(!isExpanded);
    if (!isExpanded) setHasExpanded(true);
  };

  const {
    folderIconSize = '15px',
    fileIconSize = '15px',
    labelSize = 'text13',
    showTooltipArrow = true,
    tooltipVariant,
    row,
    activeColor = 'brand.500',
    hoverColor = 'brand.600',
  } = appearance ?? {};

  return (
    <FolderContents path={shouldFetch ? path : null}>
      {({ resources, isPending, isError }) => (
        <Box pl={level * 2}>
          <Flex
            data-testid="resource-tree-node"
            data-path={path}
            align="center"
            p={1}
            borderRadius="sm"
            role="group"
            {...row}
          >
            <chakra.button
              type="button"
              aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${name}`}
              aria-expanded={isExpanded}
              mr={2}
              display="flex"
              cursor="pointer"
              {...controlStyles}
              onClick={toggle}
            >
              <Icon
                fontSize="text12"
                color={text.primary}
                as={isExpanded ? ChevronDownIcon : ChevronRightIcon}
              />
            </chakra.button>
            {shouldFetch && isPending ? (
              <Skeleton
                height="16px"
                width="100%"
                css={{
                  '--start-color': 'gray.300',
                  '--end-color': 'gray.100',
                }}
              />
            ) : (
              <chakra.button
                type="button"
                textAlign="start"
                flex="1"
                display="flex"
                alignItems="center"
                gap="5px"
                overflow="hidden"
                cursor="pointer"
                aria-current={isActive ? 'location' : undefined}
                aria-expanded={!onSelectFolder ? isExpanded : undefined}
                {...controlStyles}
                onClick={onSelectFolder ? () => onSelectFolder(path) : toggle}
              >
                <FolderSVG dimensions={folderIconSize} />
                <Tooltip
                  content={name}
                  showArrow={showTooltipArrow}
                  variant={tooltipVariant}
                  positioning={{ placement: 'right-end' }}
                >
                  <Text
                    as="span"
                    whiteSpace="nowrap"
                    fontSize={labelSize}
                    _groupHover={{ color: isActive ? activeColor : hoverColor }}
                    color={isActive ? activeColor : text.primary}
                  >
                    {name}
                  </Text>
                </Tooltip>
              </chakra.button>
            )}
          </Flex>

          <Collapsible.Root open={isExpanded}>
            <Collapsible.Content>
              {isError && (
                <Text role="status" pl={(level + 1) * 2} fontSize={labelSize}>
                  Couldn’t load this folder.
                </Text>
              )}
              {!isPending &&
                resources.map((resource) => {
                  if (resource.type === 'folder') {
                    if (resource.empty && resource.name === 'lost+found')
                      return null;
                    const childPath = `${path}/${encodeURIComponent(resource.name)}`;
                    return (
                      <FolderNode
                        key={resource._id ?? childPath}
                        path={childPath}
                        name={resource.name}
                        level={level + 1}
                        activePath={activePath}
                        activeFileId={activeFileId}
                        onSelectFolder={onSelectFolder}
                        onSelectFile={onSelectFile}
                        showFiles={showFiles}
                        appearance={appearance}
                        FolderContents={FolderContents}
                      />
                    );
                  }

                  if (!showFiles) return null;
                  const selected =
                    activeFileId !== undefined && activeFileId === resource._id;
                  return (
                    <Box
                      key={resource._id ?? resource.name}
                      pl={(level + 1) * 2}
                    >
                      <chakra.button
                        as={onSelectFile ? 'button' : 'div'}
                        type={onSelectFile ? 'button' : undefined}
                        aria-current={selected ? 'true' : undefined}
                        textAlign="start"
                        display="flex"
                        alignItems="center"
                        p={1}
                        cursor={onSelectFile ? 'pointer' : undefined}
                        gap="5px"
                        onClick={
                          onSelectFile
                            ? () => onSelectFile(resource)
                            : undefined
                        }
                        borderRadius="sm"
                        className="group"
                        {...controlStyles}
                        {...row}
                      >
                        <FileSVG
                          dimensions={fileIconSize}
                          activeColor={activeColor}
                        />
                        <Tooltip
                          content={resource.name}
                          showArrow={showTooltipArrow}
                          variant={tooltipVariant}
                          positioning={{ placement: 'right-end' }}
                        >
                          <Text
                            as="span"
                            fontSize={labelSize}
                            whiteSpace="nowrap"
                            color={selected ? activeColor : undefined}
                            _groupHover={{
                              color: selected ? activeColor : hoverColor,
                            }}
                          >
                            {resource.name}
                          </Text>
                        </Tooltip>
                      </chakra.button>
                    </Box>
                  );
                })}
            </Collapsible.Content>
          </Collapsible.Root>
        </Box>
      )}
    </FolderContents>
  );
}

export function FileTree({
  rootPath = 'my-files',
  showFiles = true,
  ...props
}: FileTreeProps) {
  return (
    <FolderNode
      key={rootPath}
      path={rootPath}
      name="My Files"
      level={0}
      showFiles={showFiles}
      {...props}
    />
  );
}
