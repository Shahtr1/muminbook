import type { ConfirmationConfig } from '@/ui/modals/ModalContext';
import ConfirmationModal from '@/ui/modals/ConfirmationModal';

export const GlobalModalHost = ({
  modalConfig,
}: {
  modalConfig: ConfirmationConfig | null;
}) => {
  if (!modalConfig) return null;

  const { type, props } = modalConfig;

  switch (type) {
    case 'confirm':
      return (
        <ConfirmationModal
          isOpen
          onClose={props.onCancel}
          yesLabel={props.yesLabel}
          yesVariant={props.yesVariant}
          title={props.title}
          onSave={props.onConfirm}
        >
          {props.body}
        </ConfirmationModal>
      );

    default:
      return null;
  }
};
