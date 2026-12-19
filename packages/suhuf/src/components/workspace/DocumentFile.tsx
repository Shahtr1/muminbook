import { Box, Button, Flex, Text } from '@chakra-ui/react';
import type { NativeDocument } from '@muminbook/core';
import { getDocument } from '@muminbook/web/files/resources';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useQuery } from '@tanstack/react-query';
import { useDocumentDraft } from '../../hooks/useDocumentDraft';
import type { SuhufPosition } from '../../types';
import { DocumentEditor } from './DocumentEditor';
import { documentText } from './documentText';

type FileProps = {
  id: string;
  name: string;
  position?: SuhufPosition;
  onPositionChange: (position: SuhufPosition) => void;
};

const labels = {
  saved: 'Saved',
  pending: 'Changes pending',
  saving: 'Saving…',
  failed: 'Save failed. Your draft is still open.',
  conflict: 'A newer version has been saved.',
};

function LoadedDocument({
  id,
  initial,
  ...props
}: FileProps & { initial: NativeDocument }) {
  const state = useDocumentDraft(id, initial);
  const toast = useXToast();
  return (
    <Flex flex="1" minH="0" minW="0" direction="column">
      <DocumentEditor
        {...props}
        content={state.draft.content}
        onChange={state.change}
        status={
          <>
            <Text role="status" fontSize="xs">
              {labels[state.status]}
            </Text>
            {state.status === 'failed' && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => void state.save()}
              >
                Retry save
              </Button>
            )}
            {state.status === 'conflict' && !state.latest && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => void state.compare().catch(toast.error)}
              >
                Review saved version
              </Button>
            )}
          </>
        }
      />
      {state.latest && (
        <Box p="3" borderTopWidth="1px">
          <Text fontSize="sm" fontWeight="semibold">
            Saved version
          </Text>
          <Text maxH="20" overflow="auto" whiteSpace="pre-wrap" fontSize="sm">
            {documentText(state.latest.content)}
          </Text>
          <Button
            size="xs"
            maxW="full"
            h="auto"
            minH="6"
            py="1"
            whiteSpace="normal"
            onClick={state.saveAfterReview}
          >
            Replace with my draft
          </Button>
        </Box>
      )}
    </Flex>
  );
}

export function DocumentFile(props: FileProps) {
  const document = useQuery({
    queryKey: ['suhuf-document', props.id],
    queryFn: ({ signal }) => getDocument(props.id, signal),
    gcTime: 0,
    retry: false,
  });
  if (document.isPending) return <Loader />;
  if (document.isError)
    return <SomethingWentWrong onRetry={() => void document.refetch()} />;
  return <LoadedDocument key={props.id} {...props} initial={document.data} />;
}
