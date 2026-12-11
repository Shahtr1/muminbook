import { useState, type ReactNode } from 'react';
import { ModalHost, type ConfirmationConfig } from './ModalHost';
import { ModalContext, type ConfirmationOptions } from './ModalContext';

export const ModalProvider = ({ children }: { children: ReactNode }) => {
  const [modalConfig, setModalConfig] = useState<ConfirmationConfig | null>(
    null
  );

  const closeModal = () => setModalConfig(null);

  const confirm = (options: ConfirmationOptions) =>
    new Promise<boolean>((resolve) => {
      if (modalConfig) return; // prevent stacking
      setModalConfig({
        ...options,
        onConfirm: () => {
          resolve(true);
          closeModal();
        },
        onCancel: () => {
          resolve(false);
          closeModal();
        },
      });
    });

  return (
    <ModalContext.Provider value={{ confirm }}>
      {children}
      <ModalHost config={modalConfig} />
    </ModalContext.Provider>
  );
};
