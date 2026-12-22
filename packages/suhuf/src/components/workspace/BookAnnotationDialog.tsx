import { Button, Flex, Text, Textarea } from '@chakra-ui/react';
import { XModal } from '@muminbook/web/ui/modals/XModal';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  annotationQueryKey,
  createBookAnnotation,
  type BookAnnotation,
} from '../../suhuf.service';

export function BookAnnotationDialog({
  source,
  passage,
  selectedText,
  requireComment = false,
  onClose,
  onSave = createBookAnnotation,
}: {
  source: string;
  passage: number;
  selectedText: string;
  requireComment?: boolean;
  onClose: () => void;
  onSave?: typeof createBookAnnotation;
}) {
  const { text } = useSemanticColors();
  const queryClient = useQueryClient();
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (requireComment && !comment.trim()) {
      setError('Write a comment before saving.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        source,
        passage,
        selectedText,
        color: 'yellow',
        comment: comment.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: annotationQueryKey });
      onClose();
    } catch {
      setError(
        `Could not save this ${requireComment ? 'comment' : 'highlight'}. Check the selected words and try again.`
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <XModal
      isOpen
      title={requireComment ? 'Comment on passage' : 'Highlight passage'}
      onClose={saving ? undefined : onClose}
      footer={
        <Flex gap="2">
          <Button variant="ghost" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={saving} onClick={() => void save()}>
            {requireComment ? 'Save comment' : 'Save highlight'}
          </Button>
        </Flex>
      }
    >
      <Flex direction="column" gap="3" w="full" minW={0}>
        <Text color={text.secondary} fontSize="sm" lineClamp={3}>
          {selectedText}
        </Text>
        <Textarea
          aria-label={
            requireComment ? 'Private comment' : 'Private comment (optional)'
          }
          placeholder={
            requireComment
              ? 'Write a private comment'
              : 'Add a private comment (optional)'
          }
          maxLength={4000}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
        {error && (
          <Text role="alert" color="red.400" fontSize="sm">
            {error}
          </Text>
        )}
      </Flex>
    </XModal>
  );
}

export function BookAnnotationDialogPreview() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Highlight selected words</Button>
      {open && (
        <BookAnnotationDialog
          source="sahih"
          passage={1}
          selectedText="In the name of Allah, the Entirely Merciful"
          onSave={async () => ({}) as BookAnnotation}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
