import { Flex, Icon } from '@chakra-ui/react';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import {
  ResponsiveActionBar,
  type ResponsiveAction,
} from '@muminbook/web/ui/ResponsiveActionBar';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { Resource } from '@muminbook/web/files/types';
import { suhufSidebarHover } from '../../suhufIdentity';
import {
  CopyResourceIcon,
  MoveResourceIcon,
  NewFileIcon,
  NewFolderIcon,
  PinFolderIcon,
  RefreshFilesIcon,
  RenameResourceIcon,
  TrashResourceIcon,
  UnpinFolderIcon,
} from '../icons/PersonalFileActionIcons';
import { useWorkspaceActionStyles } from '../workspace/hooks/useWorkspaceActionStyles';
import { WorkspaceSidebarSearch } from './WorkspaceSidebarSearch';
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
  const { icon, text } = useSemanticColors();
  const { w: _width, h: _height, ...actionStyles } = useWorkspaceActionStyles();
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
    <WorkspaceSidebarSearch
      label="Search My Files"
      closeLabel="Close file search"
      value={searchValue}
      onChange={onSearchChange}
      renderHeading={(searchButton) => (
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
                leadingButton={searchButton}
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
      )}
    />
  );
}
