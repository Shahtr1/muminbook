import { Button, Flex, Stack, Text } from '@chakra-ui/react';
import type { NativeDocument, DocumentNode } from '@muminbook/core';
import { useState } from 'react';
import { DocumentEditor } from './DocumentEditor';
import { DocumentConflictReview } from './DocumentConflictReview';

const saved: NativeDocument = {
  schemaVersion: 1,
  revision: 2,
  content: {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 2, id: '321b2884-e6d6-42e7-a70a-71f25c621371' },
        content: [{ type: 'text', text: 'Saved study notes' }],
      },
      {
        type: 'paragraph',
        attrs: { id: '321b2884-e6d6-42e7-a70a-71f25c621372' },
        content: [
          { type: 'text', text: 'Saved note: ', marks: [{ type: 'bold' }] },
          {
            type: 'text',
            text: 'Prepare questions for the next reading session.',
          },
        ],
      },
      {
        type: 'paragraph',
        attrs: { dir: 'rtl', id: '321b2884-e6d6-42e7-a70a-71f25c621373' },
        content: [{ type: 'text', text: 'ملاحظات الدراسة' }],
      },
      ...Array.from({ length: 8 }, (_, index) => ({
        type: 'paragraph',
        attrs: {
          id: `321b2884-e6d6-42e7-a70a-71f25c6214${String(index).padStart(2, '0')}`,
        },
        content: [
          {
            type: 'text',
            text: `Reading note ${index + 1}: check the reference and prepare a question.`,
          },
        ],
      })),
    ],
  },
};
const draft: DocumentNode = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      attrs: { id: '321b2884-e6d6-42e7-a70a-71f25c621374' },
      content: [
        {
          type: 'text',
          text: 'My draft: write a reflection for the reading group.',
        },
      ],
    },
  ],
};

export function DocumentConflictReviewPreview() {
  const [content, setContent] = useState(draft);
  const [review, setReview] = useState(true);
  const [status, setStatus] = useState('A newer version has been saved.');
  return (
    <Stack w="full" gap={3}>
      <Button
        alignSelf="start"
        variant="outline"
        size="sm"
        onClick={() => {
          setContent(draft);
          setReview(true);
          setStatus('A newer version has been saved.');
        }}
      >
        Reset conflict example
      </Button>
      <Flex
        direction="column"
        h="480px"
        minW={0}
        borderWidth="1px"
        overflow="hidden"
      >
        <DocumentEditor
          name="Study notes"
          content={content}
          onChange={setContent}
          status={
            <Text role="status" fontSize="xs">
              {status}
            </Text>
          }
        />
        {review && (
          <DocumentConflictReview
            saved={saved}
            onUseSaved={async () => {
              setContent(saved.content);
              setReview(false);
              setStatus('Using the saved version.');
              return true;
            }}
            onKeepDraft={() => {
              setReview(false);
              setStatus('Draft saved.');
            }}
          />
        )}
      </Flex>
    </Stack>
  );
}
