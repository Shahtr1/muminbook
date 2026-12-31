import { Button, Flex, Popover, Portal } from '@chakra-ui/react';
import {
  validateBookComment,
  type HadithLanguage,
  type HadithSection,
} from '@muminbook/core';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { useRef, useState } from 'react';
import {
  nextPendingAnnotationId,
  useCreateBookAnnotation,
} from '../../hooks/useBookAnnotationChanges';
import {
  type createBookAnnotation,
  type BookAnnotation,
} from '../../services/suhuf.service';
import { BookCommentField } from './BookCommentField';

export function BookCommentPopover({
  source,
  passage,
  language,
  selectedText,
  textOffset,
  section,
  anchorRect,
  label = '',
  onClose,
  onSave,
}: {
  source: string;
  passage: number;
  language?: HadithLanguage;
  selectedText: string;
  textOffset?: number;
  section?: HadithSection;
  anchorRect: { x: number; y: number; width: number; height: number };
  label?: string;
  onClose: () => void;
  onSave?: (
    input: Parameters<typeof createBookAnnotation>[1]
  ) => Promise<BookAnnotation>;
}) {
  const { mutate: create, isPending: saving } = useCreateBookAnnotation(onSave);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const submission = useRef<{ comment: string; id: string }>(undefined);
  const invalid = Boolean(validateBookComment(comment));

  function save() {
    if (invalid || saving) return;
    const normalized = comment.trim();
    if (submission.current?.comment !== normalized)
      submission.current = { comment: normalized, id: crypto.randomUUID() };
    setError('');
    window.getSelection()?.removeAllRanges();
    create(
      {
        id: nextPendingAnnotationId(),
        label,
        input: {
          source,
          passage,
          language,
          selectedText,
          textOffset,
          section,
          color: 'yellow',
          comment: normalized,
          requestId: submission.current.id,
        },
      },
      {
        onSuccess: onClose,
        onError: (failure) => {
          if (
            failure &&
            typeof failure === 'object' &&
            'status' in failure &&
            (failure.status === 409 || failure.status === 429)
          ) {
            setError(
              failure.message || 'Could not save this comment. Try again.'
            );
            return;
          }
          setError('Could not save this comment. Try again.');
        },
      }
    );
  }

  return (
    <Popover.Root
      open={!saving}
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
              <BookCommentField
                value={comment}
                disabled={saving}
                saveError={error}
                onChange={(value) => {
                  setComment(value);
                  setError('');
                }}
              />
              <Flex justify="end" gap="2">
                <Button
                  size="xs"
                  variant="ghost"
                  disabled={saving}
                  onClick={onClose}
                >
                  Cancel
                </Button>
                <Button size="xs" disabled={saving || invalid} onClick={save}>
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
