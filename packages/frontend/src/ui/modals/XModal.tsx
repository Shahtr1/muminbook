import type { ReactNode } from 'react';
import { useBreakpointValue, Dialog, Portal } from '@chakra-ui/react';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const XModal = ({
  isOpen,
  onClose,
  title,
  children,
  footer = null,
  showCloseButton = true,
}: {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  showCloseButton?: boolean;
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
      trapFocus
      preventScroll
      onOpenChange={(e) => {
        if (!e.open) {
          onClose();
        }
      }}
    >
      <Portal>
        <Dialog.Backdrop />

        <Dialog.Positioner>
          <Dialog.Content
            width={isMobile ? 'calc(100% - 32px)' : undefined}
            borderRadius="sm"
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

            {showCloseButton && <Dialog.CloseTrigger />}

            <Dialog.Body display="flex">{children}</Dialog.Body>

            {footer && <Dialog.Footer>{footer}</Dialog.Footer>}
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
};
