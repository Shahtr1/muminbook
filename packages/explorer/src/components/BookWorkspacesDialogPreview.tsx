import { Button, Stack, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { BookWorkspacesDialog } from './BookWorkspacesDialog';

export function BookWorkspacesDialogPreview() {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState(
    'Choose an existing study or start another.'
  );
  return (
    <Stack>
      <Button data-overlay-trigger="" onClick={() => setOpen(true)}>
        Open book chooser
      </Button>
      <Text role="status">{action}</Text>
      {open && (
        <BookWorkspacesDialog
          book="Saheeh International"
          workspaces={Array.from({ length: 10 }, (_, i) => ({
            id: String(i),
            title: `Study ${i + 1}`,
          }))}
          onSelect={(id) => {
            setAction(`Opened Study ${Number(id) + 1}.`);
            setOpen(false);
          }}
          onNew={() => {
            setAction('Opened in a new Suhuf.');
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
          onRetry={() => setAction('Retried loading workspaces.')}
        />
      )}
    </Stack>
  );
}
