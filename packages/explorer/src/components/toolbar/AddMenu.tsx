import { LuChevronDown, LuCirclePlus } from 'react-icons/lu';
import {
  Box,
  Button,
  Input,
  Menu,
  Text,
  useDisclosure,
  useToken,
  Portal,
} from '@chakra-ui/react';
import {
  InputGroup,
  InputRightAddon,
} from '@muminbook/web/ui/forms/InputGroup';

import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { FileSVG } from '@muminbook/web/ui/icons/FileSVG';
import { useEffect, useState } from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
export const AddMenu = ({ onCreate, ...rest }) => {
  const { surface } = useSemanticColors();
  const [menuBackground] = useToken('colors', [surface.base]);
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
      onOpenChange={({ open }) => (open ? onOpen() : onClose())}
      positioning={{
        placement: 'bottom',
      }}
    >
      <Menu.Trigger asChild {...rest}>
        <Button size={{ base: 'xs', lg: 'sm' }} variant="ghost">
          <LuCirclePlus />
          New
          <LuChevronDown />
        </Button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content style={{ backgroundColor: menuBackground }}>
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
