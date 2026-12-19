import {
  Box,
  chakra,
  Collapsible,
  Flex,
  Icon,
  Skeleton,
  Text,
  type FlexProps,
  type TextProps,
} from '@chakra-ui/react';
import {
  useEffect,
  useEffectEvent,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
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
  nativeLabelTooltip?: boolean;
  fitWidth?: boolean;
  row?: Pick<FlexProps, 'p' | 'bg' | 'borderRadius' | '_hover' | 'gap'>;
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
  folderExpansion?: {
    states?: Readonly<Record<string, boolean>>;
    onChange: (id: string, expanded: boolean) => void;
  };
  onSelectFolder?: (path: string) => void;
  onSelectFolderEntry?: (folder: Entry, parentPath: string) => void;
  onSelectFile?: (file: Entry, folderPath: string) => void;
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
  folder?: Entry;
  parentPath?: string;
  colors: Pick<ReturnType<typeof useSemanticColors>, 'border' | 'text'>;
  name: string;
  level: number;
}

const controlStyles = {
  _focusVisible: { outline: '2px solid', outlineColor: 'brand.500' },
} as const;

function revealActiveFile(element: HTMLButtonElement | null) {
  if (!element) return;
  const frame = requestAnimationFrame(() =>
    element.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  );
  return () => cancelAnimationFrame(frame);
}

function TreeLabel({
  name,
  appearance,
  ...props
}: TextProps & { name: string; appearance?: FileTreeAppearance }) {
  const label = (
    <Text
      as="span"
      whiteSpace="nowrap"
      flexShrink={appearance?.fitWidth ? 1 : 0}
      truncate={appearance?.fitWidth}
      title={appearance?.nativeLabelTooltip ? name : undefined}
      {...props}
    >
      {name}
    </Text>
  );
  if (appearance?.nativeLabelTooltip) return label;

  return (
    <Tooltip
      content={name}
      showArrow={appearance?.showTooltipArrow ?? true}
      variant={appearance?.tooltipVariant}
      positioning={{ placement: 'right-end' }}
    >
      {label}
    </Tooltip>
  );
}

function FolderNode<Entry extends TreeEntry>({
  path,
  folder,
  parentPath,
  colors: { border, text },
  name,
  level,
  activePath,
  revealPath,
  activeFileId,
  folderExpansion,
  onSelectFolder,
  onSelectFolderEntry,
  onSelectFile,
  showFiles,
  showRoot,
  fileIcon,
  appearance,
  FolderContents,
}: FolderNodeProps<Entry>) {
  const folderId = folder?._id;
  const isActive = activePath === path;
  const pathToExpand = revealPath ?? activePath;
  const containsActivePath =
    pathToExpand === path || pathToExpand?.startsWith(`${path}/`);
  const [localExpanded, setLocalExpanded] = useState(
    Boolean(containsActivePath)
  );
  const savedExpansion = folderId
    ? folderExpansion?.states?.[folderId]
    : undefined;
  const isExpanded = savedExpansion ?? localExpanded;
  const [hasExpanded, setHasExpanded] = useState(false);
  const shouldFetch = level === 0 || hasExpanded || isExpanded;
  const hideRoot = !showRoot && level === 0;

  const revealFolder = useEffectEvent(() => {
    if (savedExpansion !== undefined && !activeFileId) return;
    setLocalExpanded(true);
    setHasExpanded(true);
    if (folderId && savedExpansion !== true)
      folderExpansion?.onChange(folderId, true);
  });
  useEffect(() => {
    if (containsActivePath) revealFolder();
  }, [pathToExpand, containsActivePath, activeFileId]);

  const toggle = () => {
    if (folderId && folderExpansion) {
      folderExpansion.onChange(folderId, !isExpanded);
    } else {
      setLocalExpanded(!isExpanded);
    }
    if (!isExpanded) setHasExpanded(true);
  };

  const {
    folderIconSize = '15px',
    fileIconSize = '15px',
    labelSize = 'text13',
    row,
    rowHeight = 28,
    activeColor = 'brand.500',
    activeBackground,
    loadingBackground,
    hoverColor = 'brand.600',
    branchColor = border.default,
    outlineFolders,
    fileIndent,
  } = appearance ?? {};
  const activeLabel = activeBackground ? hoverColor : activeColor;
  const FileIcon = fileIcon ?? FileSVG;
  const guideInset = '12px';
  const guideHeight = rowHeight / 2;

  const branch = !hideRoot && {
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
        <Box data-tree-branch="">
          {hideRoot && isPending && (
            <Skeleton
              data-testid="resource-tree-skeleton"
              h={`${rowHeight}px`}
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
              minH={`${rowHeight}px`}
              position={
                loadingBackground && shouldFetch && isPending
                  ? 'relative'
                  : undefined
              }
              borderRadius="sm"
              role="group"
              className="group"
              {...row}
              px="6px"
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
                mr={1}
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
                  cursor="pointer"
                  aria-current={isActive ? 'location' : undefined}
                  aria-expanded={!onSelectFolder ? isExpanded : undefined}
                  {...controlStyles}
                  onClick={() => {
                    if (onSelectFolder) onSelectFolder(path);
                    else {
                      if (folder && parentPath !== undefined)
                        onSelectFolderEntry?.(folder, parentPath);
                      toggle();
                    }
                  }}
                >
                  <Box as="span" flexShrink={0} color={text.secondary}>
                    <FolderSVG
                      dimensions={folderIconSize}
                      outline={outlineFolders}
                    />
                  </Box>
                  <TreeLabel
                    name={name}
                    appearance={appearance}
                    fontSize={labelSize}
                    fontWeight={
                      isActive && activeBackground ? 'medium' : undefined
                    }
                    _groupHover={{
                      color: isActive ? activeLabel : hoverColor,
                    }}
                    color={isActive ? activeLabel : text.primary}
                  />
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
                        folder={resource}
                        parentPath={path}
                        colors={{ border, text }}
                        name={resource.name}
                        level={level + 1}
                        activePath={activePath}
                        revealPath={revealPath}
                        activeFileId={activeFileId}
                        folderExpansion={folderExpansion}
                        onSelectFolder={onSelectFolder}
                        onSelectFolderEntry={onSelectFolderEntry}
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
                    >
                      <chakra.button
                        ref={selected ? revealActiveFile : undefined}
                        as={onSelectFile ? 'button' : 'div'}
                        type={onSelectFile ? 'button' : undefined}
                        aria-current={selected ? 'true' : undefined}
                        textAlign="start"
                        display="flex"
                        w="full"
                        minW={0}
                        alignItems="center"
                        p={1}
                        minH={`${rowHeight}px`}
                        cursor={onSelectFile ? 'pointer' : undefined}
                        gap="5px"
                        onClick={
                          onSelectFile
                            ? () => onSelectFile(resource, path)
                            : undefined
                        }
                        borderRadius="sm"
                        className="group"
                        {...controlStyles}
                        {...row}
                        px="6px"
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
                        <TreeLabel
                          name={resource.name}
                          appearance={appearance}
                          fontSize={labelSize}
                          fontWeight={
                            selected && activeBackground ? 'medium' : undefined
                          }
                          color={selected ? activeLabel : undefined}
                          _groupHover={{
                            color: selected ? activeLabel : hoverColor,
                          }}
                        />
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
  const colors = useSemanticColors();
  return (
    <Box w={props.appearance?.fitWidth ? 'full' : 'max-content'} minW="full">
      <FolderNode
        key={rootPath}
        colors={colors}
        path={rootPath}
        name={rootLabel}
        level={0}
        showFiles={showFiles}
        showRoot={showRoot}
        {...props}
      />
    </Box>
  );
}
