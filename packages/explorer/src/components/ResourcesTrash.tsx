import { explorerScrollbarClassName } from './scrollbar/ExplorerScrollbar';
import { useExplorerRoutes } from '../routing/hooks/useExplorerRoutes';
import {
  chakra,
  Flex,
  Menu,
  Text,
  useDisclosure,
  Portal,
} from '@chakra-ui/react';
import { TrashSVG } from '@muminbook/web/ui/icons/TrashSVG';
import { Link, useLocation } from 'react-router-dom';
import { HiDotsVertical } from 'react-icons/hi';
import { ActionItems } from './ActionItems';
import ConfirmationModal from '@muminbook/web/ui/modals/ConfirmationModal';
import { useEmptyTrashResource } from '../hooks/trash/useEmptyTrashResource';
import { useIsTrashEmpty } from '../hooks/trash/useIsTrashEmpty';
import { useRestoreAllResource } from '../hooks/trash/useRestoreAllResource';
import { useState } from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export const ResourcesTrash = ({ onNavigate }: { onNavigate: () => void }) => {
  const { state, surface } = useSemanticColors();
  const { emptyTrash } = useIsTrashEmpty();
  const { explorerPath } = useExplorerRoutes();
  const location = useLocation();

  const { mutate: emptyTrashResource } = useEmptyTrashResource();
  const { mutate: restoreAllResource } = useRestoreAllResource();

  const isTrashView = location.pathname.startsWith(explorerPath('trash'));

  const { open: isOpen, onOpen, onClose } = useDisclosure();
  const [actionType, setActionType] = useState(null);

  const openModal = (type) => {
    setActionType(type);
    onOpen();
  };

  const handleAction = () => {
    if (actionType === 'empty') {
      emptyTrashResource();
    } else if (actionType === 'restore') {
      restoreAllResource();
    }
    onClose();
  };

  const modalTitle =
    actionType === 'empty' ? 'Empty Trash' : 'Restore All Items';
  const modalText =
    actionType === 'empty'
      ? 'Are you sure you want to empty trash?'
      : 'Are you sure you want to restore all items?';

  return (
    <>
      <Flex
        align="center"
        minH="36px"
        pr={1}
        rounded="sm"
        bg={isTrashView ? surface.subtle : undefined}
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
          fontWeight={isTrashView ? 'semibold' : 'regular'}
          color={isTrashView ? state.active : undefined}
        >
          <Link
            to={explorerPath('trash')}
            aria-current={isTrashView ? 'page' : undefined}
            onClick={onNavigate}
          >
            <TrashSVG dimensions="18px" empty={emptyTrash} />
            Recycle Bin
          </Link>
        </Flex>
        <Menu.Root
          lazyMount
          unmountOnExit
          positioning={{
            placement: 'right-start',
          }}
        >
          <Menu.Trigger
            alignItems="center"
            cursor="pointer"
            height="100%"
            data-testid="trash-actions-menu"
            css={{
              '& > span': {
                height: '100%',
                display: 'flex',
                alignItems: 'center',
              },
            }}
            asChild
          >
            <chakra.button
              display="flex"
              type="button"
              aria-label="Recycle Bin actions"
              alignItems="center"
              justifyContent="center"
              boxSize="32px"
            >
              <HiDotsVertical size={15} />
            </chakra.button>
          </Menu.Trigger>

          <Portal>
            <Menu.Positioner>
              <Menu.Content className={explorerScrollbarClassName}>
                <ActionItems
                  variant="trash"
                  onEmptyTrash={() => openModal('empty')}
                  onRestoreAll={() => openModal('restore')}
                />
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>
      </Flex>

      <ConfirmationModal
        isOpen={isOpen}
        onClose={onClose}
        title={modalTitle}
        yesLabel="Yes"
        noLabel="No"
        onSave={handleAction}
        yesVariant={actionType === 'empty' ? 'danger' : 'solid'}
      >
        <Text>{modalText}</Text>
      </ConfirmationModal>
    </>
  );
};
