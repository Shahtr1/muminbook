import type { ReactNode } from 'react';
import {
  Button,
  type ButtonProps,
  type SystemStyleObject,
} from '@chakra-ui/react';
import { XModal } from '@/ui/modals/XModal';

const ConfirmationModal = ({
  isOpen,
  onClose,
  yesLabel = 'Submit',
  noLabel = 'Cancel',
  children,
  title = 'Action',
  onSave,
  yesVariant = 'solid',
  contentStyles,
}: {
  isOpen: boolean;
  onClose: () => void;
  yesLabel?: string;
  noLabel?: string;
  children?: ReactNode;
  title?: ReactNode;
  onSave: () => void;
  yesVariant?: ButtonProps['variant'];
  contentStyles?: SystemStyleObject;
}) => {
  const handleSave = () => {
    onSave();
    onClose();
  };

  const footer = (
    <>
      <Button
        data-testid="confirm-cancel"
        onClick={onClose}
        variant="ghost"
        mr={3}
        size={{ base: 'sm', sm: 'md' }}
      >
        {noLabel}
      </Button>
      <Button
        data-testid="confirm-submit"
        onClick={handleSave}
        size={{ base: 'sm', sm: 'md' }}
        variant={yesVariant}
      >
        {yesLabel}
      </Button>
    </>
  );

  return (
    <XModal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      footer={footer}
      contentStyles={contentStyles}
    >
      {children}
    </XModal>
  );
};

export default ConfirmationModal;
