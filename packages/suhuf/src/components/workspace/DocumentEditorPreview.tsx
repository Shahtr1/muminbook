import { Button, Flex, Text } from '@chakra-ui/react';
import type { DocumentCitation, DocumentNode } from '@muminbook/core';
import { useState } from 'react';
import { DocumentEditor } from './DocumentEditor';

const sample: DocumentNode = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { id: '3e497128-bfb2-46fb-915e-12efcb564ab1', level: 2 },
      content: [{ type: 'text', text: 'Study notes' }],
    },
    {
      type: 'paragraph',
      attrs: { id: 'f43a99c1-2b9c-49ef-a123-c6cf1f96d65f' },
      content: [
        {
          type: 'text',
          text: 'Write a reflection or outline a question for your teacher.',
        },
        {
          type: 'citation',
          attrs: {
            address: {
              source: 'sahih',
              edition: 'sample',
              kind: 'ayah',
              passage: '1',
            },
            label: 'Saheeh International · 1:1',
          },
        },
      ],
    },
    {
      type: 'paragraph',
      attrs: { id: '798cf6cb-9490-4432-b115-e76a8a090e6b', dir: 'rtl' },
      content: [{ type: 'text', text: 'ملاحظات الدراسة' }],
    },
  ],
};

export function DocumentEditorPreview() {
  const [content, setContent] = useState(sample);
  const [opened, setOpened] = useState(false);
  const [link, setLink] = useState<{
    finish: (citation?: DocumentCitation) => void;
  }>();
  return (
    <Flex
      w="full"
      direction="column"
      h="320px"
      minW="0"
      borderWidth="1px"
      borderRadius="md"
      overflow="hidden"
    >
      <DocumentEditor
        name="Study notes"
        content={content}
        onChange={setContent}
        choosingSource={Boolean(link)}
        onChooseSource={(_text, finish) => setLink({ finish })}
        onCitationOpen={() => setOpened(true)}
        status={
          opened && <Text role="status">Opened the sample citation.</Text>
        }
      />
      {link && (
        <Flex gap="2" p="2">
          <Button
            size="sm"
            onClick={() => {
              link.finish({
                address: {
                  source: 'sahih',
                  edition: 'sample',
                  kind: 'ayah',
                  passage: '1',
                },
                label: 'Saheeh International · 1:1',
              });
              setLink(undefined);
            }}
          >
            Link to sample passage
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              link.finish();
              setLink(undefined);
            }}
          >
            Cancel
          </Button>
        </Flex>
      )}
    </Flex>
  );
}
