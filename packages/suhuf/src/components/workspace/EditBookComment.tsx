import { Button, Flex, Textarea } from '@chakra-ui/react';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useState } from 'react';
import { useEditBookComment } from '../../hooks/useBookAnnotationChanges';
import { updateBookAnnotation, type BookAnnotation } from '../../suhuf.service';

export function EditBookComment({
  id,
  comment,
  onClose,
  onSave = updateBookAnnotation,
}: {
  id: string;
  comment: string;
  onClose: () => void;
  onSave?: typeof updateBookAnnotation;
}) {
  const [draft, setDraft] = useState(comment);
  const { mutate: save, isPending } = useEditBookComment(onSave);
  const toast = useXToast();
  return (
    <XModal
      isOpen
      title="Edit comment"
      onClose={isPending ? undefined : onClose}
      footer={
        <Flex gap="2">
          <Button
            size="sm"
            variant="ghost"
            disabled={isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={isPending || !draft.trim() || draft.trim() === comment}
            onClick={() =>
              save(
                { id, comment: draft.trim() },
                {
                  onSuccess: onClose,
                  onError: () =>
                    toast.error({
                      message: 'Could not save this comment. Try again.',
                    }),
                }
              )
            }
          >
            Save comment
          </Button>
        </Flex>
      }
    >
      <Textarea
        aria-label="Private comment"
        value={draft}
        maxLength={4000}
        onChange={(event) => setDraft(event.target.value)}
        disabled={isPending}
      />
    </XModal>
  );
}

export function EditBookCommentPreview() {
  const [comment, setComment] = useState('Ask my teacher about this passage.');
  const [editing, setEditing] = useState(false);
  return (
    <Flex direction="column" gap="2" align="start">
      {comment}
      <Button size="xs" onClick={() => setEditing(true)}>
        Edit comment
      </Button>
      {editing && (
        <EditBookComment
          id="sample"
          comment={comment}
          onClose={() => setEditing(false)}
          onSave={async (_id, input) => {
            setComment(input.comment ?? comment);
            return {} as BookAnnotation;
          }}
        />
      )}
    </Flex>
  );
}
