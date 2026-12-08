import type { ReactNode } from 'react';
import { Button, type ButtonProps } from '@chakra-ui/react';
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
}: {
  isOpen: boolean;
  onClose: () => void;
  yesLabel?: string;
  noLabel?: string;
  children?: ReactNode;
  title?: ReactNode;
  onSave: () => void;
  yesVariant?: ButtonProps['variant'];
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
    <XModal isOpen={isOpen} onClose={onClose} title={title} footer={footer}>
      {children}
    </XModal>
  );
};

export default ConfirmationModal;
