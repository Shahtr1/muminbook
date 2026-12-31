import { Button, Flex } from '@chakra-ui/react';
import { validateBookComment } from '@muminbook/core';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { useState } from 'react';
import { useEditBookComment } from '../../hooks/useBookAnnotationChanges';
import {
  updateBookAnnotation,
  type BookAnnotation,
} from '../../services/suhuf.service';
import { BookCommentField } from './BookCommentField';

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
  const [error, setError] = useState('');
  const invalid = Boolean(validateBookComment(draft));
  const unchanged = draft.trim() === comment;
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
            disabled={isPending || invalid || unchanged}
            onClick={() => {
              if (isPending || invalid || unchanged) return;
              setError('');
              save(
                { id, comment: draft.trim() },
                {
                  onSuccess: onClose,
                  onError: () =>
                    setError('Could not save this comment. Try again.'),
                }
              );
            }}
          >
            Save comment
          </Button>
        </Flex>
      }
    >
      <BookCommentField
        value={draft}
        onChange={(value) => {
          setDraft(value);
          setError('');
        }}
        disabled={isPending}
        saveError={error}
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
