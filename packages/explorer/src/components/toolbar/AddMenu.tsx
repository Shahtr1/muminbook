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
  type ButtonProps,
} from '@chakra-ui/react';
import type { ResourceInput } from '@muminbook/web/files/types';
import { InputGroup } from '@muminbook/web/ui/forms/InputGroup';

import { FolderSVG } from '@muminbook/web/ui/icons/FolderSVG';
import { FileSVG } from '@muminbook/web/ui/icons/FileSVG';
import { useEffect, useState } from 'react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { productLimits } from '@muminbook/core';
import { explorerScrollbarClassName } from '../scrollbar/ExplorerScrollbar';
export const AddMenu = ({
  onCreate,
  ...rest
}: ButtonProps & {
  onCreate: (resource: Omit<ResourceInput, 'path'>) => void;
}) => {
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
        ...(showFileInput && { fileFormat: 'document' }),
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
      <Menu.Trigger asChild>
        <Button size={{ base: 'xs', lg: 'sm' }} variant="ghost" {...rest}>
          <LuCirclePlus />
          New
          <LuChevronDown />
        </Button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content
            className={explorerScrollbarClassName}
            style={{ backgroundColor: menuBackground }}
          >
            {showFileInput || showFolderInput ? (
              <Box px={2} py={1} display="flex" gap={1} alignItems="center">
                <InputGroup size={{ base: 'xs', sm: 'sm' }} flex="1">
                  <Input
                    data-testid="add-input"
                    maxLength={productLimits.maxResourceNameLength}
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
                <Menu.Item
                  value="file"
                  data-testid="add-file-option"
                  closeOnSelect={false}
                  px={3}
                  py={2}
                  gap={2}
                  _highlighted={{ bg: hoverBg }}
                  onSelect={() => setShowFileInput(true)}
                >
                  <FileSVG dimensions="15px" activeColor="brand.500" />
                  <Text fontSize={{ base: 'text12', sm: 'text13' }}>
                    Document
                  </Text>
                </Menu.Item>
                <Menu.Item
                  value="folder"
                  data-testid="add-folder-option"
                  closeOnSelect={false}
                  px={3}
                  py={2}
                  gap={2}
                  _highlighted={{ bg: hoverBg }}
                  onSelect={() => setShowFolderInput(true)}
                >
                  <FolderSVG dimensions="15px" />
                  <Text fontSize={{ base: 'text12', sm: 'text13' }}>
                    Folder
                  </Text>
                </Menu.Item>
              </>
            )}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
};
