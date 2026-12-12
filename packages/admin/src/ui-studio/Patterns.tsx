import { useModal } from '@muminbook/web/ui/modals/useModal';
import {
  Button,
  Dialog,
  Flex,
  Popover,
  Portal,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useState } from 'react';

export function Dialogs() {
  const { confirm } = useModal();
  const [outcome, setOutcome] = useState('');
  async function openConfirmation() {
    const confirmed = await confirm({
      title: <Dialog.Title>Save the sample note?</Dialog.Title>,
      body: 'This example records your choice in UI Studio.',
      yesLabel: 'Save sample',
    });
    setOutcome(confirmed ? 'Sample saved.' : 'Confirmation dismissed.');
  }
  return (
    <Stack gap={3}>
      <Flex wrap="wrap" gap={2}>
        <Button size="sm" onClick={openConfirmation}>
          Open confirmation
        </Button>
        <Popover.Root lazyMount unmountOnExit>
          <Popover.Trigger asChild>
            <Button size="sm" variant="outline">
              Open popover
            </Button>
          </Popover.Trigger>
          <Portal>
            <Popover.Positioner>
              <Popover.Content maxW="calc(100vw - 2rem)">
                <Popover.Arrow>
                  <Popover.ArrowTip />
                </Popover.Arrow>
                <Popover.Body>
                  <Popover.Title>Study tip</Popover.Title>
                  <Text fontSize="sm">
                    Keep references together in a study folder.
                  </Text>
                </Popover.Body>
                <Popover.CloseTrigger asChild>
                  <Button size="xs" variant="ghost">
                    Dismiss tip
                  </Button>
                </Popover.CloseTrigger>
              </Popover.Content>
            </Popover.Positioner>
          </Portal>
        </Popover.Root>
      </Flex>
      <Text fontSize="sm" role="status">
        {outcome}
      </Text>
    </Stack>
  );
}
