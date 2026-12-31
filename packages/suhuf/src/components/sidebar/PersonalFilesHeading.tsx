import { chakra, Flex, Icon } from '@chakra-ui/react';
import { useLayoutEffect, useRef } from 'react';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { XSearch } from '@muminbook/web/ui/XSearch';
import {
  ResponsiveActionBar,
  type ResponsiveAction,
} from '@muminbook/web/ui/ResponsiveActionBar';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { Resource } from '@muminbook/web/files/types';
import { suhufSidebarHover } from '../../suhufIdentity';
import {
  CloseFileSearchIcon,
  CopyResourceIcon,
  MoveResourceIcon,
  NewFileIcon,
  NewFolderIcon,
  PinFolderIcon,
  RefreshFilesIcon,
  RenameResourceIcon,
  SearchFilesIcon,
  TrashResourceIcon,
  UnpinFolderIcon,
} from '../icons/PersonalFileActionIcons';
import { useWorkspaceActionStyles } from '../workspace/hooks/useWorkspaceActionStyles';
import { WorkspaceSidebarHeading } from './WorkspaceSidebarHeading';

export type PersonalFilesAction =
  'file' | 'folder' | 'refresh' | 'rename' | 'copy' | 'move' | 'trash' | 'pin';

export function PersonalFilesHeading({
  selected,
  onSelectRoot,
  onAction,
  searchValue,
  onSearchChange,
}: {
  selected?: Pick<Resource, 'type' | 'name' | 'pinned'>;
  onSelectRoot: () => void;
  onAction: (action: PersonalFilesAction, label: string) => void;
  searchValue?: string;
  onSearchChange: (value: string | undefined) => void;
}) {
  const { border, icon, text } = useSemanticColors();
  const { w: _width, h: _height, ...actionStyles } = useWorkspaceActionStyles();
  const searchButton = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  useLayoutEffect(() => {
    if (searchValue === undefined && restoreFocus.current) {
      searchButton.current?.focus();
      restoreFocus.current = false;
    }
  }, [searchValue]);
  function closeSearch() {
    restoreFocus.current = true;
    onSearchChange(undefined);
  }

  if (searchValue !== undefined)
    return (
      <Flex
        align="center"
        gap="1"
        px="1.5"
        pt="1"
        pb="2"
        mb="1.5"
        flexShrink={0}
        borderBottomWidth="1px"
        borderColor={border.subtle}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            closeSearch();
          }
        }}
      >
        <XSearch
          focused
          size="xs"
          inputAriaLabel="Search My Files"
          placeholder="Search My Files"
          value={searchValue}
          onChange={onSearchChange}
        />
        <Tooltip content="Close file search">
          <chakra.button
            type="button"
            aria-label="Close file search"
            css={actionStyles}
            boxSize="26px"
            flexShrink={0}
            onClick={closeSearch}
          >
            <Icon boxSize="15px" asChild>
              <CloseFileSearchIcon />
            </Icon>
          </chakra.button>
        </Tooltip>
      </Flex>
    );

  const action = (
    id: PersonalFilesAction,
    label: string,
    Icon: typeof NewFileIcon
  ): ResponsiveAction => ({
    id,
    label,
    icon: (
      <Icon
        aria-hidden="true"
        color={
          id === 'trash'
            ? undefined
            : 'var(--suhuf-file-action-icon, currentColor)'
        }
      />
    ),
    onSelect: () => onAction(id, label),
    danger: id === 'trash',
  });
  const actions = [
    action('file', 'New file', NewFileIcon),
    action('folder', 'New folder', NewFolderIcon),
    action('refresh', 'Refresh My Files', RefreshFilesIcon),
  ];
  if (selected) {
    actions.push(action('rename', 'Rename', RenameResourceIcon));
    if (selected.type === 'folder')
      actions.push(
        selected.pinned
          ? action('pin', 'Unpin folder', UnpinFolderIcon)
          : action('pin', 'Pin folder', PinFolderIcon)
      );
    if (selected.type !== 'folder' || selected.name !== 'lost+found')
      actions.push(action('copy', 'Copy', CopyResourceIcon));
    actions.push(
      action('move', 'Move to folder', MoveResourceIcon),
      action('trash', 'Move to Trash', TrashResourceIcon)
    );
  }

  return (
    <WorkspaceSidebarHeading
      title="My Files"
      icon={<FolderSVG dimensions="13px" outline />}
      selected={!selected}
      onSelect={onSelectRoot}
      actions={
        <Flex
          flex="1 1 auto"
          minW="54px"
          maxW={selected ? '138px' : '110px'}
          marginInlineStart="auto"
        >
          <ResponsiveActionBar
            leadingButton={
              <Tooltip content="Search My Files">
                <chakra.button
                  ref={searchButton}
                  type="button"
                  aria-label="Search My Files"
                  css={actionStyles}
                  boxSize="26px"
                  flexShrink={0}
                  onClick={() => onSearchChange('')}
                >
                  <Icon boxSize="15px" asChild>
                    <SearchFilesIcon />
                  </Icon>
                </chakra.button>
              </Tooltip>
            }
            label="My Files actions"
            overflowLabel="More file actions"
            actions={actions}
            maxVisible={3}
            buttonSize={26}
            appearance={{
              iconButton: {
                unstyled: true,
                css: { ...actionStyles, '& svg': { boxSize: '15px' } },
              },
              popoverButton: {
                color: text.primary,
                fontSize: 'text13',
                borderRadius: 'sm',
                css: {
                  '--suhuf-file-action-icon': actionStyles.color,
                  _hover: {
                    bg: suhufSidebarHover,
                    '--suhuf-file-action-icon': icon.active,
                  },
                },
              },
            }}
          />
        </Flex>
      }
    />
  );
}
