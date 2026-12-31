import { explorerScrollbarClassName } from './scrollbar/ExplorerScrollbar';
import { useExplorerRoutes } from '../routing/hooks/useExplorerRoutes';
import { Button, Flex, Input, Text, Field } from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { useCopyResource } from '../hooks/useCopyResource';
import { useMoveResource } from '../hooks/useMoveResource';
import { FileTree } from '@muminbook/web/ui/file-tree/FileTree';
import { ResourceFolderContents } from '@muminbook/web/ui/file-tree/ResourceFolderContents';
import { useLocation } from 'react-router-dom';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

const TransferResourceModal = ({
  isOpen,
  onClose,
  isCopy = true,
  id,
  path,
}) => {
  const { border } = useSemanticColors();
  const borderColor = border.subtle;
  const { getResourcePath } = useExplorerRoutes();
  const location = useLocation();
  const currentPath = getResourcePath(location.pathname) || 'my-files';

  const [destinationPath, setDestinationPath] = useState(path || '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { mutate: copyResource } = useCopyResource();
  const { mutate: moveResource } = useMoveResource();

  useEffect(() => {
    if (isOpen) {
      setDestinationPath(path);
      setErrors({});
    }
  }, [isOpen]);

  const handleSave = () => {
    if (!destinationPath.trim()) {
      setErrors({ destinationPath: 'Path is required.' });
      return;
    }

    const cleanedPath = destinationPath.endsWith('/')
      ? destinationPath.slice(0, -1)
      : destinationPath;

    if (isCopy)
      copyResource({
        id,
        destinationPath: decodeURIComponent(cleanedPath),
      });
    else
      moveResource({
        id,
        destinationPath: decodeURIComponent(cleanedPath),
      });

    onClose();
  };

  const removeError = (field) => {
    setErrors((prev) => {
      const updated = { ...prev };
      delete updated[field];
      return updated;
    });
  };

  const footer = (
    <>
      <Button
        onClick={onClose}
        variant="ghost"
        mr={3}
        size={{ base: 'sm', sm: 'md' }}
      >
        Cancel
      </Button>
      <Button
        colorPalette="blue"
        onClick={handleSave}
        size={{ base: 'sm', sm: 'md' }}
        data-testid={isCopy ? 'transfer-copy-submit' : 'transfer-move-submit'}
      >
        {isCopy ? 'Copy' : 'Move'}
      </Button>
    </>
  );

  return (
    <XModal
      isOpen={isOpen}
      onClose={onClose}
      title={isCopy ? 'Copy Resource' : 'Move Resource'}
      footer={footer}
    >
      <Flex flexDir="column" w="100%" gap={2}>
        <Field.Root id="destinationPath" invalid={!!errors?.destinationPath}>
          <Input
            data-testid="transfer-destination-input"
            autoFocus
            value={destinationPath}
            onChange={(e) => {
              setDestinationPath(e.target.value);
              removeError('destinationPath');
            }}
            placeholder="Enter destination path"
            size={{ base: 'sm', sm: 'md' }}
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          />
          <Field.ErrorText>{errors?.destinationPath}</Field.ErrorText>
        </Field.Root>
        <Text fontSize="text13">Choose destination folder:</Text>
        <Flex
          maxH="150px"
          className={explorerScrollbarClassName}
          overflow="auto"
          width="100%"
          border="1px solid"
          borderColor={borderColor}
          borderRadius="sm"
          flexDir="column"
        >
          <FileTree
            FolderContents={ResourceFolderContents}
            activePath={currentPath}
            onSelectFolder={(path) => setDestinationPath(path)}
            showFiles={false}
          />
        </Flex>
      </Flex>
    </XModal>
  );
};

export default TransferResourceModal;
