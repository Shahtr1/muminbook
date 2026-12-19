import { Button, Input, Field } from '@chakra-ui/react';
import {
  InputGroup,
  InputRightAddon,
} from '@muminbook/web/ui/forms/InputGroup';

import { useEffect, useState } from 'react';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { useRenameResource } from '../hooks/useRenameResource';

const RenameResourceModal = ({
  isOpen,
  onClose,
  id,
  type,
  name,
  fileFormat,
}: {
  isOpen: boolean;
  onClose: () => void;
  id?: string;
  type?: 'file' | 'folder';
  name?: string;
  fileFormat?: 'document';
}) => {
  const plainFile = type === 'file' && fileFormat !== 'document';
  const baseName =
    plainFile && name ? name.replace(/\.txt$/, '') : (name ?? '');

  const [newName, setNewName] = useState(baseName);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const { mutate: renameResource } = useRenameResource();

  const title =
    fileFormat === 'document'
      ? 'Rename Document'
      : type === 'file'
        ? 'Rename File'
        : 'Rename Folder';

  useEffect(() => {
    if (isOpen) {
      setNewName(baseName);
      setErrors({});
    }
  }, [isOpen, baseName]);

  const removeError = (field) => {
    setErrors((prev) => {
      const updated = { ...prev };
      delete updated[field];
      return updated;
    });
  };

  const handleSave = () => {
    if (!id) return;
    if (!newName?.trim()) {
      setErrors({ name: 'Name is required.' });
      return;
    }

    renameResource({ id, name: newName });
    onClose();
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
      >
        Rename
      </Button>
    </>
  );

  return (
    <XModal isOpen={isOpen} onClose={onClose} title={title} footer={footer}>
      <Field.Root id="name" invalid={!!errors?.name}>
        <InputGroup size={{ base: 'sm', sm: 'md' }} flex="1">
          <Input
            autoFocus
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              removeError('name');
            }}
            placeholder="New name"
            size={{ base: 'sm', sm: 'md' }}
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          />
          {plainFile && <InputRightAddon>.txt</InputRightAddon>}
        </InputGroup>
        <Field.ErrorText>{errors?.name}</Field.ErrorText>
      </Field.Root>
    </XModal>
  );
};

export default RenameResourceModal;
