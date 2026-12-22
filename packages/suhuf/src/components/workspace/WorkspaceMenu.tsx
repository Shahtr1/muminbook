import {
  Box,
  Button,
  Flex,
  Input,
  Popover,
  Text,
  chakra,
  Portal,
} from '@chakra-ui/react';

import { Tooltip } from '@muminbook/web/ui/tooltip';
import { AddIcon } from '@muminbook/web/ui/icons/chakraIcons';
import { useState } from 'react';
import { useIsMutating } from '@tanstack/react-query';
import { suhufIdentity } from '../../suhufIdentity';
import { BsPencilFill } from 'react-icons/bs';
import {
  renameSuhufMutationKey,
  useRenameSuhuf,
} from '../../hooks/useRenameSuhuf';
import { IoCheckmarkOutline, IoCloseOutline } from 'react-icons/io5';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { runAfterInterruption } from '@muminbook/web/navigation/interruptionGuard';

export const WorkspaceMenu = ({ suhuf, onOpenNewSuhuf, onSuhufRenamed }) => {
  const { mutate: renameSuhuf } = useRenameSuhuf(onSuhufRenamed);
  const renaming =
    useIsMutating({
      mutationKey: renameSuhufMutationKey,
      predicate: ({ state }) =>
        (state.variables as { id?: string } | undefined)?.id === suhuf._id,
    }) > 0;
  const { icon, text } = useSemanticColors();
  const inputAppearance = useWindowInputAppearance();
  const iconColor = icon.default;
  const addButtonColor = text.contrast;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(suhuf?.title || '');

  const handleAddSuhuf = () => {
    runAfterInterruption(onOpenNewSuhuf);
    setIsMenuOpen(false);
    cancelEdit();
  };

  const startEdit = () => {
    setEditedTitle(suhuf?.title || '');
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setEditedTitle(suhuf?.title || '');
    setIsEditing(false);
  };

  const confirmEdit = (id) => {
    if (renaming) return;
    renameSuhuf({ id, title: editedTitle });
    setIsEditing(false);
  };

  return (
    <Popover.Root
      lazyMount
      unmountOnExit
      open={isMenuOpen}
      autoFocus={false}
      onOpenChange={({ open }) => {
        setIsMenuOpen(open);
        if (!open) setIsEditing(false);
      }}
      positioning={{
        placement: 'bottom',
      }}
    >
      <Popover.Trigger asChild>
        <chakra.button
          type="button"
          aria-label="Suhuf options"
          data-window-header-control=""
          display="flex"
          cursor="pointer"
          alignItems="center"
          justifyContent="center"
          w={{ base: 'var(--window-header-control-width, 32px)', md: '28px' }}
          h={{ base: 'var(--window-header-control-height, 36px)', md: '28px' }}
          css={{
            '& img': {
              boxSize: { mdDown: 'var(--window-header-icon-size, 22px)' },
            },
          }}
          mr={{ base: 0, md: 1 }}
          p={0}
        >
          <suhufIdentity.icon dimensions="20px" />
        </chakra.button>
      </Popover.Trigger>

      <Portal>
        <Popover.Positioner>
          <XPopoverContent
            aria-label="Suhuf options"
            css={{ '--popover-size': '200px' }}
            maxW="var(--available-width)"
            p={2}
          >
            <Flex direction="column" gap={2}>
              {!isEditing ? (
                <Flex w="100%" justify="space-between" align="center" gap={2}>
                  <Tooltip
                    content={suhuf?.title || 'Loading...'}
                    variant="inverted"
                    positioning={{
                      placement: 'left',
                    }}
                  >
                    <Text
                      fontSize="sm"
                      fontWeight="semibold"
                      minW={0}
                      whiteSpace="nowrap"
                      overflow="hidden"
                      textOverflow="ellipsis"
                    >
                      {suhuf?.title || 'Loading...'}
                    </Text>
                  </Tooltip>

                  <Tooltip
                    content="Rename Suhuf"
                    variant="inverted"
                    positioning={{
                      placement: 'right',
                    }}
                  >
                    <Box cursor="pointer" asChild>
                      <button
                        type="button"
                        aria-label="Rename Suhuf"
                        disabled={renaming}
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit();
                        }}
                      >
                        <BsPencilFill size="12px" />
                      </button>
                    </Box>
                  </Tooltip>
                </Flex>
              ) : (
                <Flex align="center" justify="space-between" gap={2}>
                  <Input
                    size="xs"
                    {...inputAppearance}
                    aria-label="Suhuf title"
                    disabled={renaming}
                    minW={0}
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Enter') {
                        confirmEdit(suhuf._id);
                      }
                      if (e.key === 'Escape') {
                        cancelEdit();
                      }
                    }}
                    autoFocus
                  />

                  <Flex>
                    <Tooltip
                      content="Confirm"
                      variant="inverted"
                      positioning={{
                        placement: 'top',
                      }}
                    >
                      <Box color="brand.500" cursor="pointer" asChild>
                        <button
                          type="button"
                          aria-label="Confirm rename"
                          disabled={renaming}
                          onClick={(e) => {
                            e.stopPropagation();
                            confirmEdit(suhuf._id);
                          }}
                        >
                          <IoCheckmarkOutline size="21px" />
                        </button>
                      </Box>
                    </Tooltip>

                    <Tooltip
                      content="Cancel"
                      variant="inverted"
                      positioning={{
                        placement: 'top',
                      }}
                    >
                      <Box color="red.500" cursor="pointer" asChild>
                        <button
                          type="button"
                          aria-label="Cancel rename"
                          onClick={(e) => {
                            e.stopPropagation();
                            cancelEdit();
                          }}
                        >
                          <IoCloseOutline size="21px" />
                        </button>
                      </Box>
                    </Tooltip>
                  </Flex>
                </Flex>
              )}

              {/* Created At */}
              <Flex justify="space-between">
                <Text fontSize="xs" fontWeight="bold" color={iconColor}>
                  Created At
                </Text>
                <Text fontSize="xs">
                  {suhuf?.createdAt
                    ? new Date(suhuf?.createdAt).toLocaleDateString()
                    : 'Unknown'}
                </Text>
              </Flex>

              {onOpenNewSuhuf && (
                <Button
                  size="xs"
                  h={{ base: '32px', md: '22px' }}
                  gap={3}
                  color={addButtonColor}
                  onClick={handleAddSuhuf}
                >
                  Add new Suhuf
                  <AddIcon fontSize="9px" />
                </Button>
              )}
            </Flex>
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
};
