import {
  Box,
  Button,
  Flex,
  Input,
  Menu,
  Text,
  useDisclosure,
  Portal,
} from '@chakra-ui/react';
import {
  InputGroup,
  InputRightAddon,
} from '@muminbook/web/ui/forms/InputGroup';

import { AddIcon } from '@muminbook/web/ui/icons/chakraIcons';
import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { FileSVG } from '@muminbook/web/ui/icons/FileSVG';
import { useEffect, useState } from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
export const AddMenu = ({ onCreate, ...rest }) => {
  const { surface } = useSemanticColors();
  const hoverBg = surface.subtle;

  const [showFileInput, setShowFileInput] = useState(false);
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const { open: isOpen, onOpen, onClose } = useDisclosure();

  const handleReset = () => {
    setShowFileInput(false);
    setShowFolderInput(false);
    setInputValue('');
  };

  const handleCreate = () => {
    if (onCreate) {
      onCreate({
        type: showFileInput ? 'file' : 'folder',
        name: inputValue,
      });
    }

    handleReset();
    onClose();
  };

  useEffect(() => {
    if (!isOpen) {
      handleReset();
    }
  }, [isOpen]);

  return (
    <Menu.Root
      lazyMount
      unmountOnExit
      open={isOpen}
      onOpenChange={({ open }) => {
        if (open) {
        } else {
          onClose?.();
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
        css={{ '& > span': { height: '100%' } }}
        {...rest}
        asChild
      >
        <Flex onClick={isOpen ? onClose : onOpen}>
          <Flex
            align="center"
            gap={1}
            bg="brand.500"
            borderRadius="sm"
            px={2}
            cursor="pointer"
            justify="center"
            h="23px"
            w={{ base: 'auto', sm: '50px' }}
          >
            <AddIcon color="#fff" fontSize={{ base: '8px', sm: '9px' }} />
            <Text
              color="#fff"
              fontSize={{ base: '11px', sm: 'text12' }}
              display={{ base: 'none', sm: 'initial' }}
            >
              Add
            </Text>
          </Flex>
        </Flex>
      </Menu.Trigger>

      <Portal>
        <Menu.Positioner>
          <Menu.Content>
            {showFileInput || showFolderInput ? (
              <Box px={2} py={1} display="flex" gap={1} alignItems="center">
                <InputGroup size={{ base: 'xs', sm: 'sm' }} flex="1">
                  <Input
                    data-testid="add-input"
                    placeholder={showFileInput ? 'File name' : 'Folder name'}
                    autoFocus
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreate();
                      if (e.key === 'Escape') {
                        handleReset();
                        onClose();
                      }
                    }}
                  />
                  {showFileInput && <InputRightAddon>.txt</InputRightAddon>}
                </InputGroup>
                <Button
                  data-testid="confirm-create"
                  size={{ base: 'xs', sm: 'sm' }}
                  colorPalette="brand"
                  onClick={handleCreate}
                  whiteSpace="nowrap"
                >
                  Create
                </Button>
              </Box>
            ) : (
              <>
                <Box
                  data-testid="add-file-option"
                  px={3}
                  py={2}
                  display="flex"
                  alignItems="center"
                  gap={2}
                  _hover={{ bg: hoverBg }}
                  w="100%"
                  asChild
                >
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      setShowFileInput(true);
                    }}
                  >
                    <FileSVG dimensions="15px" activeColor="brand.500" />
                    <Text
                      fontSize={{
                        base: 'text12',
                        sm: 'text13',
                      }}
                    >
                      File
                    </Text>
                  </button>
                </Box>
                <Box
                  data-testid="add-folder-option"
                  px={3}
                  py={2}
                  display="flex"
                  alignItems="center"
                  gap={2}
                  _hover={{ bg: hoverBg }}
                  w="100%"
                  asChild
                >
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      setShowFolderInput(true);
                    }}
                  >
                    <FolderSVG dimensions="15px" />
                    <Text
                      fontSize={{
                        base: 'text12',
                        sm: 'text13',
                      }}
                    >
                      Folder
                    </Text>
                  </button>
                </Box>
              </>
            )}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
};
