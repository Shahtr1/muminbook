import { Flex, Text } from '@chakra-ui/react';
import type { DocumentCitation, DocumentNode } from '@muminbook/core';
import { useState } from 'react';
import { DocumentEditor } from './DocumentEditor';
import { LinkDestinationControls } from './LinkDestinationControls';
import { DocumentLinkDestination } from './DocumentLinkDestination';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { suhufWindowAppearance } from '../../suhufIdentity';

const sampleBooks = [
  { uuid: 'indopak', label: "The Holy Qur'an" },
  { uuid: 'sahih', label: 'Saheeh International' },
];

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
      type: 'quotation',
      attrs: {
        original: 'Guidance comes from the source text.',
        address: {
          source: 'sahih',
          edition: 'sample',
          kind: 'ayah',
          passage: '1',
        },
        label: 'Saheeh International · 1:1',
      },
      content: [
        {
          type: 'paragraph',
          attrs: { id: 'f5ab0f44-2e29-40bc-bfed-5b7f2dd0a775' },
          content: [
            { type: 'text', text: 'Guidance comes from this source text.' },
          ],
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

export function DocumentEditorPreview({
  repairExample = false,
}: {
  repairExample?: boolean;
}) {
  const [content, setContent] = useState(sample);
  const [opened, setOpened] = useState(false);
  const [link, setLink] = useState<{
    finish: (citation?: DocumentCitation) => void;
    text: string;
    kind?: 'book' | 'document';
  }>();
  const [source, setSource] = useState('sahih');
  const sourceLabel = `${sampleBooks.find((book) => book.uuid === source)?.label} · 1:1`;
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Flex
        w="full"
        direction={{ base: 'column', md: 'row' }}
        h="480px"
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
          surahs={[
            { uuid: 1, totalAyat: 7 },
            { uuid: 2, totalAyat: 286 },
          ]}
          onChooseSource={(text, finish, kind) =>
            setLink({ text, finish, kind })
          }
          onCitationOpen={(address, _rect, repair) => {
            if (
              repairExample &&
              'edition' in address &&
              address.edition === 'sample'
            )
              repair?.('The cited source edition has changed.');
            else setOpened(true);
          }}
          status={
            opened && <Text role="status">Opened the sample citation.</Text>
          }
        />
        {link?.kind === 'document' ? (
          <DocumentLinkDestination
            selectedText={link.text}
            openDocuments={[
              {
                _id: 'b'.repeat(24),
                name: 'Study notes',
                type: 'file',
                fileFormat: 'document',
              },
            ]}
            loadDocument={async () => ({
              schemaVersion: 1,
              revision: 0,
              content: sample,
            })}
            searchFiles={async () => ({
              matches: [
                {
                  _id: 'b'.repeat(24),
                  name: 'Study notes',
                  type: 'file',
                  fileFormat: 'document',
                  path: 'my-files/Study notes',
                },
              ],
              hasMore: false,
            })}
            onAdd={(citation) => {
              link.finish(citation);
              setLink(undefined);
            }}
            onCancel={() => {
              link.finish();
              setLink(undefined);
            }}
          />
        ) : (
          link && (
            <LinkDestinationControls
              sources={sampleBooks}
              source={source}
              selectedText={link.text}
              status={sourceLabel}
              canAdd
              onSourceChange={setSource}
              onAdd={() => {
                link.finish({
                  address: {
                    source,
                    edition: repairExample ? 'current-sample' : 'sample',
                    kind: 'ayah',
                    passage: '1',
                  },
                  label: sourceLabel,
                });
                setLink(undefined);
              }}
              onCancel={() => {
                link.finish();
                setLink(undefined);
              }}
            />
          )
        )}
      </Flex>
    </WindowAppearanceContext.Provider>
  );
}
