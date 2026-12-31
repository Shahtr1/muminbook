import { Button, Flex, Text } from '@chakra-ui/react';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { registerInterruptionGuard } from '@muminbook/web/navigation/interruptionGuard';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useSuhufWorkspaceContext } from '../../workspace/hooks/useSuhufWorkspaceContext';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { suhufWindowAppearance } from '../../suhufIdentity';

export function SourceLinkInterruptionGuard() {
  const { sourceLink, finishSourceLink } = useSuhufWorkspaceContext();
  const [open, setOpen] = useState(false);
  const resolve = useRef<((allowed: boolean) => void) | undefined>(undefined);
  useEffect(() => {
    if (!sourceLink) return;
    const unregister = registerInterruptionGuard(
      () =>
        new Promise<boolean>((done) => {
          resolve.current = done;
          setOpen(true);
        })
    );
    return () => {
      unregister();
      resolve.current?.(false);
      resolve.current = undefined;
      setOpen(false);
    };
  }, [sourceLink]);
  useEffect(() => {
    if (!sourceLink) return;
    function cancel(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) finishSourceLink();
    }
    function confirmLeave(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener('keydown', cancel);
    window.addEventListener('beforeunload', confirmLeave);
    return () => {
      window.removeEventListener('keydown', cancel);
      window.removeEventListener('beforeunload', confirmLeave);
    };
  }, [sourceLink, finishSourceLink]);

  function answer(cancelSelection: boolean) {
    const done = resolve.current;
    resolve.current = undefined;
    flushSync(() => {
      setOpen(false);
      if (cancelSelection) finishSourceLink();
    });
    done?.(cancelSelection);
  }
  return <SourceLinkInterruptionDialog open={open} onAnswer={answer} />;
}

function SourceLinkInterruptionDialog({
  open,
  onAnswer: answer,
}: {
  open: boolean;
  onAnswer: (cancel: boolean) => void;
}) {
  return (
    <XModal
      isOpen={open}
      title="Cancel passage selection?"
      onClose={() => answer(false)}
      footer={
        <Flex gap="2">
          <Button variant="ghost" onClick={() => answer(false)}>
            Keep selecting
          </Button>
          <Button onClick={() => answer(true)}>Cancel selection</Button>
        </Flex>
      }
    >
      <Text>
        Cancel choosing a passage to continue with this action. Your Document
        selection and original reading position will be restored.
      </Text>
    </XModal>
  );
}

export function SourceLinkInterruptionPreview() {
  const [open, setOpen] = useState(false);
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Button size="sm" onClick={() => setOpen(true)}>
        Try leaving passage selection
      </Button>
      <SourceLinkInterruptionDialog
        open={open}
        onAnswer={() => setOpen(false)}
      />
    </WindowAppearanceContext.Provider>
  );
}
