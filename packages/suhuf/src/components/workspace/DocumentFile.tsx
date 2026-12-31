import { Button, Flex, Text } from '@chakra-ui/react';
import type { NativeDocument } from '@muminbook/core';
import { getDocument } from '@muminbook/web/files/resources';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useQuery } from '@tanstack/react-query';
import { useDocumentDraft } from '../../hooks/useDocumentDraft';
import type { Direction, SuhufPosition } from '../../types';
import { useEffect } from 'react';
import { DocumentEditor } from './DocumentEditor';
import { DocumentConflictReview } from './DocumentConflictReview';
import { useSuhufWorkspaceContext } from '../../workspace/hooks/useSuhufWorkspaceContext';
import { useFollowBookCitation } from '../../hooks/useFollowBookCitation';
import { DocumentBacklinks } from './DocumentBacklinks';

type FileProps = {
  id: string;
  name: string;
  direction: Direction;
  position?: SuhufPosition;
  onPositionChange: (position: SuhufPosition) => void;
  onTextSelection?: () => void;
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
  direction,
  ...props
}: FileProps & { initial: NativeDocument }) {
  const state = useDocumentDraft(id, initial);
  const toast = useXToast();
  const {
    pendingCitation,
    takeCitation,
    sourceLink,
    beginSourceLink,
    discardSourceLink,
    surahs,
  } = useSuhufWorkspaceContext();
  useEffect(() => () => discardSourceLink(id), [discardSourceLink, id]);
  const followCitation = useFollowBookCitation();
  return (
    <Flex flex="1" minH="0" minW="0" direction="column">
      <DocumentEditor
        {...props}
        content={state.draft.content}
        onChange={state.change}
        choosingSource={sourceLink?.file === id}
        surahs={surahs}
        onChooseSource={(text, finish, kind) =>
          beginSourceLink({ file: id, direction, text, finish, kind })
        }
        citationRequest={
          pendingCitation?.file === id ? pendingCitation : undefined
        }
        consumeCitation={takeCitation}
        onCitationOpen={(address, rect, onRepair) =>
          void followCitation(address, rect, direction, onRepair)
        }
        status={
          <>
            <DocumentBacklinks fileId={id} content={state.draft.content} />
            <Text role="status" fontSize="xs">
              {state.citationUnavailable
                ? 'A cited passage has changed or is unavailable. Open the citation to choose another destination.'
                : (state.saveError ?? labels[state.status])}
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
        <DocumentConflictReview
          saved={state.latest}
          onUseSaved={state.useSavedVersion}
          onKeepDraft={state.saveAfterReview}
        />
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
  if (document.isPending)
    return <Loader role="status" aria-label="Loading Document" />;
  if (document.isError)
    return <SomethingWentWrong onRetry={() => void document.refetch()} />;
  return <LoadedDocument key={props.id} {...props} initial={document.data} />;
}
