import { useExplorerRoutes } from '../hooks/useExplorerRoutes';
import { Menu } from '@chakra-ui/react';
import { Flex, Text, useBreakpointValue } from '@chakra-ui/react';
import {
  HiArrowCircleUp,
  HiDuplicate,
  HiFolder,
  HiPencilAlt,
  HiTrash,
} from 'react-icons/hi';
import { useLocation } from 'react-router-dom';
import { BsPinAngle, BsPinAngleFill } from 'react-icons/bs';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export const ActionItems = ({
  variant = 'resources',
  type = 'folder',
  pinned = false,
  onRename,
  onCopy,
  onMoveToFolder,
  onMoveToTrash,
  onRestore,
  onDelete,
  onRestoreAll,
  onEmptyTrash,
  onPin,
}: {
  variant?: string;
  type?: string;
  pinned?: boolean;
  onRename?: () => void;
  onCopy?: () => void;
  onMoveToFolder?: () => void;
  onMoveToTrash?: () => void;
  onRestore?: () => void;
  onDelete?: () => void;
  onRestoreAll?: () => void;
  onEmptyTrash?: () => void;
  onPin?: () => void;
}) => {
  const { surface } = useSemanticColors();
  const bg = surface.subtle;
  const { explorerPath } = useExplorerRoutes();
  const location = useLocation();
  const isTrashView = location.pathname.startsWith(explorerPath('trash'));
  const isLostAndFound = location.pathname.startsWith(
    explorerPath('my-files/lost%2Bfound')
  );
  const currentIsTrash = isTrashView && variant === 'resources';

  // Responsive sizing
  const iconSize = useBreakpointValue({
    base: '13px',
    sm: '15px',
  });
  const fontSize = useBreakpointValue({
    base: '11px',
    sm: 'text13',
  });
  const gapSize = useBreakpointValue({ base: 1, sm: 2 });
  const paddingY = useBreakpointValue({ base: 1, sm: 2 });

  const renderItem = (
    testId,
    icon,
    label,
    color,
    onClick,
    isDisabled = false
  ) => (
    <Menu.Item
      value={testId}
      onClick={onClick}
      disabled={isDisabled}
      py={paddingY}
      _hover={{ bg, color }}
      color={color}
      data-testid={testId}
    >
      <Flex align="center" gap={gapSize}>
        {icon}
        <Text fontSize={fontSize} color={color}>
          {label}
        </Text>
      </Flex>
    </Menu.Item>
  );

  // Trash view (bulk actions)
  if (variant === 'trash') {
    return (
      <>
        {renderItem(
          'restore-all',
          <HiArrowCircleUp
            size={iconSize}
            color="var(--chakra-colors-green-500)"
          />,
          'Restore All',
          'green.500',
          onRestoreAll
        )}
        {renderItem(
          'empty-trash',
          <HiTrash size={iconSize} color="var(--chakra-colors-red-500)" />,
          'Empty Trash',
          'red.500',
          onEmptyTrash
        )}
      </>
    );
  }

  // Reading card placeholder
  if (variant === 'readingCard') {
    return (
      <>
        {renderItem(
          'coming-soon',
          <HiPencilAlt size={iconSize} />,
          'Coming Soon',
          undefined,
          null,
          true
        )}
      </>
    );
  }

  // Resource item / trash item actions
  return (
    <>
      {currentIsTrash ? (
        <>
          {renderItem(
            'restore',
            <HiArrowCircleUp
              size={iconSize}
              color="var(--chakra-colors-green-500)"
            />,
            'Restore',
            'green.500',
            onRestore
          )}
          {renderItem(
            'delete',
            <HiTrash size={iconSize} color="var(--chakra-colors-red-500)" />,
            'Delete',
            'red.500',
            onDelete
          )}
        </>
      ) : (
        <>
          {renderItem(
            'rename',
            <HiPencilAlt size={iconSize} />,
            'Rename',
            undefined,
            onRename
          )}
          {type === 'folder' &&
            renderItem(
              'pin',
              pinned ? (
                <BsPinAngleFill size={iconSize} />
              ) : (
                <BsPinAngle size={iconSize} />
              ),
              pinned ? 'Unpin' : 'Pin',
              undefined,
              onPin
            )}

          {!isLostAndFound &&
            renderItem(
              'copy',
              <HiDuplicate size={iconSize} />,
              'Copy',
              undefined,
              onCopy
            )}
          {renderItem(
            'move-to-folder',
            <HiFolder size={iconSize} />,
            'Move to Folder',
            undefined,
            onMoveToFolder
          )}
          {renderItem(
            'move-to-trash',
            <HiTrash size={iconSize} color="var(--chakra-colors-red-500)" />,
            'Move to Trash',
            'red.500',
            onMoveToTrash
          )}
        </>
      )}
    </>
  );
};
