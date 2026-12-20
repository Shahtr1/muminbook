import type { ReactNode } from 'react';
import {
  useBreakpointValue,
  Dialog,
  Portal,
  type SystemStyleObject,
} from '@chakra-ui/react';

export const XModal = ({
  isOpen,
  onClose,
  title,
  children,
  footer = null,
  showCloseButton = true,
  contentStyles,
}: {
  isOpen: boolean;
  onClose?: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  showCloseButton?: boolean;
  contentStyles?: SystemStyleObject;
}) => {
  const isMobile = useBreakpointValue({
    base: true,
    sm: false,
  });

  return (
    <Dialog.Root
      open={isOpen}
      placement="center"
      motionPreset="scale"
      scrollBehavior="inside"
      closeOnEscape={Boolean(onClose)}
      closeOnInteractOutside={Boolean(onClose)}
      trapFocus
      preventScroll
      onOpenChange={(e) => {
        if (!e.open) {
          onClose?.();
        }
      }}
    >
      <Portal>
        <Dialog.Backdrop />

        <Dialog.Positioner>
          <Dialog.Content
            aria-label={typeof title === 'string' ? title : undefined}
            width={isMobile ? 'calc(100% - 32px)' : undefined}
            css={[{ borderRadius: 'sm' }, contentStyles]}
            boxShadow="lg"
            overflow="hidden"
            height="auto"
          >
            {title && (
              <Dialog.Header
                fontSize={{ base: '15px', sm: '17px' }}
                borderBottom="1px solid"
              >
                {title}
              </Dialog.Header>
            )}

            {onClose && showCloseButton && <Dialog.CloseTrigger />}

            <Dialog.Body display="flex">{children}</Dialog.Body>

            {footer && <Dialog.Footer>{footer}</Dialog.Footer>}
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
};
