import {
  Button,
  Flex,
  Popover,
  Portal,
  Text,
  Textarea,
} from '@chakra-ui/react';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  annotationQueryKey,
  createBookAnnotation,
  type BookAnnotation,
} from '../../suhuf.service';

export function BookCommentPopover({
  source,
  passage,
  selectedText,
  anchorRect,
  onClose,
  onSave = createBookAnnotation,
}: {
  source: string;
  passage: number;
  selectedText: string;
  anchorRect: { x: number; y: number; width: number; height: number };
  onClose: () => void;
  onSave?: typeof createBookAnnotation;
}) {
  const queryClient = useQueryClient();
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (!comment.trim()) {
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
      setError('Could not save this comment. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Popover.Root
      open
      onOpenChange={({ open }) => {
        if (!open && !saving) onClose();
      }}
      positioning={{
        placement: 'bottom-start',
        getAnchorRect: () => anchorRect,
        gutter: 6,
      }}
    >
      <Portal>
        <Popover.Positioner>
          <XPopoverContent
            aria-label="Comment on passage"
            w="min(320px, calc(100vw - 24px))"
            p="3"
            showArrow
          >
            <Flex direction="column" gap="2">
              <Textarea
                aria-label="Private comment"
                placeholder="Write a private comment"
                maxLength={4000}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
              />
              {error && (
                <Text role="alert" color="red.400" fontSize="sm">
                  {error}
                </Text>
              )}
              <Flex justify="end" gap="2">
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={saving}
                  onClick={onClose}
                >
                  Cancel
                </Button>
                <Button size="xs" disabled={saving} onClick={() => void save()}>
                  Save comment
                </Button>
              </Flex>
            </Flex>
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}

export function BookCommentPopoverPreview() {
  const [anchorRect, setAnchorRect] = useState<DOMRect>();
  return (
    <>
      <Button
        onClick={(event) =>
          setAnchorRect(event.currentTarget.getBoundingClientRect())
        }
      >
        Comment on selected words
      </Button>
      {anchorRect && (
        <BookCommentPopover
          source="sahih"
          passage={1}
          selectedText="In the name of Allah"
          anchorRect={anchorRect}
          onSave={async () => ({}) as BookAnnotation}
          onClose={() => setAnchorRect(undefined)}
        />
      )}
    </>
  );
}
