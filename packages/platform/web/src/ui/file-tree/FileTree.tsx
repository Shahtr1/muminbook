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
import type { IconProps } from '../icons/SVG';
import { useSemanticColors } from '../theme/hooks/useSemanticColors';

export interface FileTreeAppearance {
  folderIconSize?: string;
  fileIconSize?: string;
  labelSize?: string;
  tooltipVariant?: 'inverted';
  showTooltipArrow?: boolean;
  row?: Pick<FlexProps, 'p' | 'px' | 'bg' | 'borderRadius' | '_hover'>;
  rowHeight?: number;
  activeColor?: string;
  activeBackground?: FlexProps['bg'];
  loadingBackground?: FlexProps['bg'];
  hoverColor?: FlexProps['color'];
  branchColor?: string;
  outlineFolders?: boolean;
  fileIndent?: FlexProps['ms'];
}

type TreeEntry = Pick<Resource, '_id' | 'name' | 'type' | 'empty'>;

interface FileTreeProps<Entry extends TreeEntry> {
  rootPath?: string;
  rootLabel?: string;
  showRoot?: boolean;
  activePath?: string;
  revealPath?: string;
  activeFileId?: string;
  onSelectFolder?: (path: string) => void;
  onSelectFile?: (file: Entry) => void;
  showFiles?: boolean;
  fileIcon?: ComponentType<IconProps>;
  appearance?: FileTreeAppearance;
  FolderContents: ComponentType<FileTreeFolderContentsProps<Entry>>;
}

export interface FileTreeFolderContentsProps<
  Entry extends TreeEntry = Resource,
> {
  path: string | null;
  children: (state: {
    resources: Entry[];
    isPending?: boolean;
    isError?: boolean;
  }) => ReactNode;
}

interface FolderNodeProps<Entry extends TreeEntry> extends Omit<
  FileTreeProps<Entry>,
  'rootPath' | 'rootLabel'
> {
  path: string;
  name: string;
  level: number;
}

const controlStyles = {
  _focusVisible: { outline: '2px solid', outlineColor: 'brand.500' },
} as const;

function FolderNode<Entry extends TreeEntry>({
  path,
  name,
  level,
  activePath,
  revealPath,
  activeFileId,
  onSelectFolder,
  onSelectFile,
  showFiles,
  showRoot,
  fileIcon,
  appearance,
  FolderContents,
}: FolderNodeProps<Entry>) {
  const { text } = useSemanticColors();
  const isActive = activePath === path;
  const pathToExpand = revealPath ?? activePath;
  const containsActivePath =
    pathToExpand === path || pathToExpand?.startsWith(`${path}/`);
  const [isExpanded, setIsExpanded] = useState(Boolean(containsActivePath));
  const [hasExpanded, setHasExpanded] = useState(false);
  const shouldFetch = level === 0 || hasExpanded || isExpanded;
  const hideRoot = !showRoot && level === 0;

  useEffect(() => {
    if (containsActivePath) {
      setIsExpanded(true);
      setHasExpanded(true);
    }
  }, [pathToExpand, containsActivePath]);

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
    rowHeight,
    activeColor = 'brand.500',
    activeBackground,
    loadingBackground,
    hoverColor = 'brand.600',
    branchColor,
    outlineFolders,
    fileIndent,
  } = appearance ?? {};
  const activeLabel = activeBackground ? hoverColor : activeColor;
  const FileIcon = fileIcon ?? FileSVG;
  const guideInset = '12px';
  const guideHeight = (rowHeight ?? 28) / 2;

  const branch = branchColor &&
    !hideRoot && {
      '& > [data-tree-branch]': {
        position: 'relative',
        ps: '15px',
        _before: {
          content: '""',
          position: 'absolute',
          top: 0,
          insetInlineStart: guideInset,
          w: '10px',
          h: `${guideHeight}px`,
          borderInlineStartWidth: '1px',
          borderBottomWidth: '1px',
          borderEndStartRadius: '7px',
          borderColor: branchColor,
          pointerEvents: 'none',
        },
        '&:not(:last-child)::after': {
          content: '""',
          position: 'absolute',
          top: `${guideHeight - 1}px`,
          bottom: 0,
          insetInlineStart: guideInset,
          borderInlineStartWidth: '1px',
          borderColor: branchColor,
          pointerEvents: 'none',
        },
      },
    };

  return (
    <FolderContents path={shouldFetch ? path : null}>
      {({ resources, isPending, isError }) => (
        <Box data-tree-branch="" ps={branchColor || hideRoot ? 0 : level * 2}>
          {hideRoot && isPending && (
            <Skeleton
              data-testid="resource-tree-skeleton"
              h={`${rowHeight ?? 26}px`}
              w="full"
              bg={loadingBackground}
              borderRadius={row?.borderRadius}
            />
          )}
          {!hideRoot && (
            <Flex
              data-testid="resource-tree-node"
              data-path={path}
              align="center"
              p={1}
              minH={rowHeight === undefined ? undefined : `${rowHeight}px`}
              position={
                loadingBackground && shouldFetch && isPending
                  ? 'relative'
                  : undefined
              }
              borderRadius="sm"
              role="group"
              className={branchColor ? 'group' : undefined}
              {...row}
              bg={isActive ? (activeBackground ?? row?.bg) : row?.bg}
              _hover={
                isActive && activeBackground
                  ? { bg: activeBackground }
                  : row?._hover
              }
            >
              {loadingBackground && shouldFetch && isPending && (
                <Skeleton
                  data-testid="resource-tree-skeleton"
                  position="absolute"
                  inset={0}
                  bg={loadingBackground}
                  borderRadius={row?.borderRadius}
                />
              )}
              <chakra.button
                type="button"
                aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${name}`}
                aria-expanded={isExpanded}
                mr={branchColor ? 1 : 2}
                display="flex"
                position={
                  loadingBackground && shouldFetch && isPending
                    ? 'relative'
                    : undefined
                }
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
                !loadingBackground && (
                  <Skeleton
                    height="16px"
                    width="100%"
                    css={{
                      '--start-color': 'gray.300',
                      '--end-color': 'gray.100',
                    }}
                  />
                )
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
                  <Box as="span" flexShrink={0} color={text.secondary}>
                    <FolderSVG
                      dimensions={folderIconSize}
                      outline={outlineFolders}
                    />
                  </Box>
                  <Tooltip
                    content={name}
                    showArrow={showTooltipArrow}
                    variant={tooltipVariant}
                    positioning={{ placement: 'right-end' }}
                  >
                    <Text
                      as="span"
                      truncate
                      fontSize={labelSize}
                      fontWeight={
                        isActive && activeBackground ? 'medium' : undefined
                      }
                      _groupHover={{
                        color: isActive ? activeLabel : hoverColor,
                      }}
                      color={isActive ? activeLabel : text.primary}
                    >
                      {name}
                    </Text>
                  </Tooltip>
                </chakra.button>
              )}
            </Flex>
          )}

          <Collapsible.Root open={hideRoot || isExpanded}>
            <Collapsible.Content css={branch || undefined}>
              {isError && (
                <Text role="status" pl={(level + 1) * 2} fontSize={labelSize}>
                  Couldn’t load {hideRoot ? name : 'this folder'}.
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
                        revealPath={revealPath}
                        activeFileId={activeFileId}
                        onSelectFolder={onSelectFolder}
                        onSelectFile={onSelectFile}
                        showFiles={showFiles}
                        showRoot={showRoot}
                        fileIcon={fileIcon}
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
                      data-tree-branch=""
                      ps={branchColor || hideRoot ? 0 : (level + 1) * 2}
                    >
                      <chakra.button
                        as={onSelectFile ? 'button' : 'div'}
                        type={onSelectFile ? 'button' : undefined}
                        aria-current={selected ? 'true' : undefined}
                        textAlign="start"
                        display="flex"
                        w={branchColor ? 'full' : undefined}
                        minW={0}
                        alignItems="center"
                        p={1}
                        minH={
                          rowHeight === undefined ? undefined : `${rowHeight}px`
                        }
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
                        bg={selected ? (activeBackground ?? row?.bg) : row?.bg}
                        _hover={
                          selected && activeBackground
                            ? { bg: activeBackground }
                            : row?._hover
                        }
                      >
                        <Box as="span" flexShrink={0} ms={fileIndent}>
                          <FileIcon
                            active={fileIcon ? selected : undefined}
                            dimensions={fileIconSize}
                            activeColor={activeColor}
                          />
                        </Box>
                        <Tooltip
                          content={resource.name}
                          showArrow={showTooltipArrow}
                          variant={tooltipVariant}
                          positioning={{ placement: 'right-end' }}
                        >
                          <Text
                            as="span"
                            fontSize={labelSize}
                            fontWeight={
                              selected && activeBackground
                                ? 'medium'
                                : undefined
                            }
                            truncate
                            color={selected ? activeLabel : undefined}
                            _groupHover={{
                              color: selected ? activeLabel : hoverColor,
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

export function FileTree<Entry extends TreeEntry = Resource>({
  rootPath = 'my-files',
  rootLabel = 'My Files',
  showRoot = true,
  showFiles = true,
  ...props
}: FileTreeProps<Entry>) {
  return (
    <FolderNode
      key={rootPath}
      path={rootPath}
      name={rootLabel}
      level={0}
      showFiles={showFiles}
      showRoot={showRoot}
      {...props}
    />
  );
}
