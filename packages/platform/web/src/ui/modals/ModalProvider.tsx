import { useRef, useState, type ReactNode } from 'react';
import { ModalHost, type ConfirmationConfig } from './ModalHost';
import { ModalContext, type ConfirmationOptions } from './ModalContext';

export const ModalProvider = ({ children }: { children: ReactNode }) => {
  const [modalConfig, setModalConfig] = useState<ConfirmationConfig | null>(
    null
  );

  const pending = useRef<((confirmed: boolean) => void) | null>(null);

  const confirm = (options: ConfirmationOptions) => {
    if (pending.current) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      const settle = (confirmed: boolean) => {
        if (pending.current !== resolve) return;
        pending.current = null;
        setModalConfig(null);
        resolve(confirmed);
      };
      pending.current = resolve;
      setModalConfig({
        ...options,
        onConfirm: () => settle(true),
        onCancel: () => settle(false),
      });
    });
  };

  return (
    <ModalContext.Provider value={{ confirm }}>
      {children}
      <ModalHost config={modalConfig} />
    </ModalContext.Provider>
  );
};
