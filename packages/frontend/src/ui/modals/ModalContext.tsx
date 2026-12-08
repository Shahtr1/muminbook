import type { ButtonProps } from '@chakra-ui/react';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { GlobalModalHost } from '@/ui/modals/GlobalModalHost';

export interface ConfirmationOptions {
  title?: ReactNode;
  body?: ReactNode;
  yesLabel?: string;
  yesVariant?: ButtonProps['variant'];
}

export interface ConfirmationConfig {
  type: 'confirm';
  props: ConfirmationOptions & { onConfirm: () => void; onCancel: () => void };
}

const ModalContext = createContext<{
  confirm: (options: ConfirmationOptions) => Promise<boolean>;
} | null>(null);

export const ModalProvider = ({ children }: { children: ReactNode }) => {
  const [modalConfig, setModalConfig] = useState<ConfirmationConfig | null>(
    null
  );

  const closeModal = () => setModalConfig(null);

  const confirm = (options: ConfirmationOptions) =>
    new Promise<boolean>((resolve) => {
      if (modalConfig) return; // prevent stacking
      setModalConfig({
        type: 'confirm',
        props: {
          ...options,
          onConfirm: () => {
            resolve(true);
            closeModal();
          },
          onCancel: () => {
            resolve(false);
            closeModal();
          },
        },
      });
    });

  return (
    <ModalContext.Provider value={{ confirm }}>
      {children}
      <GlobalModalHost modalConfig={modalConfig} />
    </ModalContext.Provider>
  );
};

export const useXModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useXModal must be used within ModalProvider');
  }
  return context;
};
