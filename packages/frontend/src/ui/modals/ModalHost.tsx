import ConfirmationModal from '@/ui/modals/ConfirmationModal';
import type { ConfirmationOptions } from './ModalContext';

export type ConfirmationConfig = ConfirmationOptions & {
  onConfirm: () => void;
  onCancel: () => void;
};

export const ModalHost = ({
  config,
}: {
  config: ConfirmationConfig | null;
}) => {
  if (!config) return null;

  const { title, body, yesLabel, yesVariant, onConfirm, onCancel } = config;

  return (
    <ConfirmationModal
      isOpen
      onClose={onCancel}
      yesLabel={yesLabel}
      yesVariant={yesVariant}
      title={title}
      onSave={onConfirm}
    >
      {body}
    </ConfirmationModal>
  );
};
