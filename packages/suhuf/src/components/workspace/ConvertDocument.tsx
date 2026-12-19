import { Button } from '@chakra-ui/react';
import { createResource } from '@muminbook/web/files/resources';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import { PersonalFileDialog } from '../sidebar/PersonalFileDialog';

export function ConvertDocument({
  name,
  path,
  text,
}: {
  name: string;
  path: string;
  text: string;
}) {
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const { openPersonalFile } = useSuhufWorkspaceContext();
  const folder = path.split('/').slice(0, -1).map(encodeURIComponent).join('/');
  const conversion = useMutation({
    mutationFn: (name: string) =>
      createResource({
        type: 'file',
        fileFormat: 'document',
        name,
        path: folder,
        initialText: text,
      }),
    onSuccess: async (document) => {
      openPersonalFile(document);
      await client.invalidateQueries({ queryKey: ['resources'] });
      setOpen(false);
    },
  });

  return (
    <>
      <Button
        size="xs"
        alignSelf="flex-start"
        mx="2"
        my="1"
        variant="outline"
        onClick={() => {
          conversion.reset();
          setOpen(true);
        }}
      >
        Convert a copy to Document
      </Button>
      {open && (
        <PersonalFileDialog
          operation={{ action: 'document', parentPath: folder }}
          suggestedName={name.replace(/\.txt$/i, '')}
          pending={conversion.isPending}
          error={
            conversion.isError
              ? conversion.error.message || 'Could not convert this file.'
              : undefined
          }
          onClose={() => setOpen(false)}
          onSubmit={conversion.mutate}
        />
      )}
    </>
  );
}
