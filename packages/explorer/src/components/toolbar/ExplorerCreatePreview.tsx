import { Stack, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { AddMenu } from './AddMenu';

export function ExplorerCreatePreview() {
  const [created, setCreated] = useState('');
  return (
    <Stack align="start" gap={3}>
      <AddMenu
        onCreate={({ type, name }) =>
          setCreated(
            `${type === 'file' ? 'Document' : 'Folder'} created: ${name}`
          )
        }
      />
      <Text role="status">
        {created || 'Create an extension-free Document or folder.'}
      </Text>
    </Stack>
  );
}
