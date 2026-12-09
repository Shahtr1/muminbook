import { createToaster, Portal, Toast, Toaster } from '@chakra-ui/react';
import type { ReactNode } from 'react';

const toaster = createToaster({
  placement: 'bottom',
  offsets: {
    top: '1rem',
    right: '1rem',
    bottom: 'calc(1rem + var(--app-toast-bottom-clearance, 0px))',
    left: '1rem',
  },
});

type ToastOptions = {
  title?: string;
  status: 'success' | 'error' | 'warning' | 'info' | 'loading';
  duration?: number | null;
  isClosable?: boolean;
  position?: 'bottom';
  render?: () => ReactNode;
};

export type ToastId = string;

const toast = Object.assign(
  ({ title, status, duration, isClosable, render }: ToastOptions) =>
    toaster.create({
      title,
      type: status,
      duration: duration === null ? Infinity : duration,
      closable: isClosable,
      meta: { render },
    }),
  { close: (id: ToastId) => toaster.dismiss(id) }
);

export function useToast() {
  return toast;
}

export function ToastRegion() {
  return (
    <Portal>
      <Toaster toaster={toaster}>
        {(toast) => (
          <Toast.Root
            w="fit-content"
            maxW="min(100%, 28rem)"
            overflowWrap="anywhere"
          >
            {toast.meta?.render?.() ?? (
              <>
                <Toast.Indicator />
                <Toast.Title>{toast.title}</Toast.Title>
                {toast.closable && <Toast.CloseTrigger aria-label="Close" />}
              </>
            )}
          </Toast.Root>
        )}
      </Toaster>
    </Portal>
  );
}
