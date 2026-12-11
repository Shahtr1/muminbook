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
      <Toaster toaster={toaster} pointerEvents="none">
        {(toast) => (
          <Toast.Root
            w="fit-content"
            maxW="min(100%, 28rem)"
            overflowWrap="anywhere"
            style={toast.meta?.render ? undefined : { pointerEvents: 'none' }}
            css={{
              '&[data-state=open] [data-part=close-trigger]': {
                pointerEvents: 'auto',
              },
            }}
          >
            {toast.meta?.render?.() ?? (
              <>
                <Toast.Indicator />
                <Toast.Title minW={0} me={0}>
                  {toast.title}
                </Toast.Title>
                {toast.closable && (
                  <Toast.CloseTrigger
                    aria-label="Close"
                    position="static"
                    flexShrink={0}
                  />
                )}
              </>
            )}
          </Toast.Root>
        )}
      </Toaster>
    </Portal>
  );
}
