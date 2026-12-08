import {
  Box,
  Button,
  Flex,
  Icon,
  Input,
  Menu,
  Text,
  useBreakpointValue,
  Portal,
} from '@chakra-ui/react';

import { Tooltip } from '@/components/ui/tooltip';
import { AddIcon, ChevronDownIcon } from '@/ui/icons/chakraIcons';
import { useOpenSuhuf } from '@/features/suhuf/hooks/useOpenSuhuf';
import { useState } from 'react';
import { SuhufSVG } from '@/ui/icons/SuhufSVG';
import { BsPencilFill } from 'react-icons/bs';
import { useRenameSuhuf } from '@/features/suhuf/hooks/useRenameSuhuf';
import { IoCheckmarkOutline, IoCloseOutline } from 'react-icons/io5';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const WorkspaceMenu = ({ suhuf }) => {
  const openSuhuf = useOpenSuhuf();
  const { mutate: renameSuhuf } = useRenameSuhuf();
  const { surface, icon, text } = useSemanticColors();
  const bgColor = surface.base;
  const iconColor = icon.default;
  const addButtonColor = text.contrast;
  const isSmallScreen = useBreakpointValue({
    base: true,
    sm: false,
  });

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState(suhuf?.title || '');

  const handleAddSuhuf = () => {
    openSuhuf();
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
    renameSuhuf({ id, title: editedTitle });
    setIsEditing(false);
  };

  return (
    <Menu.Root
      lazyMount
      unmountOnExit
      open={isMenuOpen}
      onOpenChange={({ open }) => {
        if (open) {
          (() => setIsMenuOpen(true))?.();
        } else {
          (() => {
            setIsMenuOpen(false);
            setIsEditing(false); // Reset editing when menu closes
          })?.();
        }
      }}
      positioning={{
        placement: 'bottom',
      }}
    >
      <Menu.Trigger
        alignItems="center"
        cursor="pointer"
        height="100%"
        css={{
          '& > span': {
            height: '100%',
          },
        }}
        asChild
      >
        <Flex>
          <Flex
            border="none"
            cursor="pointer"
            align="center"
            justify="center"
            w={isSmallScreen ? '24px' : 'auto'}
            h={isSmallScreen ? '24px' : 'auto'}
            mr={1}
            p={isSmallScreen ? '0' : '1px'}
          >
            <SuhufSVG dimensions="20px" activeColor="brand.500" />
            {!isSmallScreen && (
              <Icon fontSize="12px" color="brand.500" asChild>
                <ChevronDownIcon />
              </Icon>
            )}
          </Flex>
        </Flex>
      </Menu.Trigger>

      <Portal>
        <Menu.Positioner>
          <Menu.Content>
            <Flex direction="column" gap={2}>
              {!isEditing ? (
                <Flex w="100%" justify="space-between" align="center">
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
                    <Box asChild>
                      <button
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
                    bg="transparent"
                  />

                  <Flex>
                    <Tooltip
                      content="Confirm"
                      variant="inverted"
                      positioning={{
                        placement: 'top',
                      }}
                    >
                      <Box color="brand.500" asChild>
                        <button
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
                      <Box color="red.500" asChild>
                        <button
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

              {/* Add New Suhuf */}
              <Button size={{ base: 'sm', md: 'md' }} onClick={handleAddSuhuf}>
                <Flex p={1} justify="center" align="center" w="100%" gap={3}>
                  <Text fontSize="xs" color={addButtonColor}>
                    Add new Suhuf
                  </Text>
                  <AddIcon
                    color={addButtonColor}
                    fontSize={{ base: '8px', sm: '9px' }}
                  />
                </Flex>
              </Button>
            </Flex>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
};
