import { expect, it } from 'vitest';
import {
  countDocumentLines,
  documentBlock,
  documentBlockText,
  documentCitationKey,
  documentCitations,
  documentLocationMatches,
  documentSourceLink,
  type DocumentCitation,
  type DocumentNode,
} from '../nativeDocument.js';

const passage = {
  source: 'indopak',
  edition: 'verified-edition',
  kind: 'ayah',
  passage: '1',
};
const book = { address: passage, label: 'Al-Fatihah 1:1' };
const note = {
  kind: 'document',
  fileId: 'study',
  location: { blockId: 'intro', offset: 5, before: 'First', after: '\n' },
} as const;
const paragraph: DocumentNode = {
  type: 'paragraph',
  attrs: { id: 'intro' },
  content: [
    { type: 'text', text: 'First' },
    { type: 'hardBreak' },
    { type: 'citation', attrs: book },
    { type: 'text', text: 'Last' },
  ],
};
const document: DocumentNode = {
  type: 'doc',
  content: [
    {
      type: 'bulletList',
      content: [{ type: 'listItem', content: [paragraph] }],
    },
  ],
};

it('validates both sides of a saved document anchor in a nested block', () => {
  expect(documentBlock(document, 'intro')).toBe(paragraph);
  expect(documentBlockText(paragraph)).toBe('First\n\ufffcLast');
  expect(documentLocationMatches(document, note.location)).toBe(true);
  for (const change of [
    { blockId: 'deleted' },
    { offset: -1 },
    { offset: 1.5 },
    { offset: 100 },
    { before: 'Edited' },
    { after: 'Edited' },
  ]) {
    expect(
      documentLocationMatches(document, { ...note.location, ...change })
    ).toBe(false);
  }
});

it('distinguishes file, block, edition, and Quran-only citation destinations', () => {
  const file = { kind: 'document', fileId: 'study' } as const;
  const quran = { kind: 'quran-reference', surah: 1, ayah: 1 } as const;
  expect(documentCitationKey(file)).toBe('["document","study",null]');
  expect(documentCitationKey(note)).toBe('["document","study","intro"]');
  expect(documentCitationKey(quran)).toBe('["quran-reference",1,1]');
  expect(documentCitationKey(passage)).not.toBe(
    documentCitationKey({ ...passage, edition: 'new-edition' })
  );
  expect(documentCitationKey(note)).toBe(
    documentCitationKey({ ...note, location: { ...note.location, offset: 9 } })
  );
});

it('reads quotations, replacement links, and inline links in document order', () => {
  const replacement: DocumentCitation = { address: note, label: 'Study notes' };
  const content: DocumentNode = {
    type: 'doc',
    content: [
      { type: 'citation', attrs: book },
      { type: 'quotation', attrs: book, content: [{ type: 'paragraph' }] },
      {
        type: 'quotation',
        attrs: { ...book, replacement },
        content: [
          {
            type: 'paragraph',
            attrs: { id: 'quote' },
            content: [{ type: 'text', text: 'Exact words' }],
          },
        ],
      },
      {
        type: 'heading',
        attrs: { id: 'heading' },
        content: [
          {
            type: 'text',
            text: 'Linked note',
            marks: [
              { type: 'bold' },
              { type: documentSourceLink },
              { type: documentSourceLink, attrs: { ...replacement } },
            ],
          },
          { type: 'text', text: 'Plain words' },
        ],
      },
      paragraph,
    ],
  };
  expect(documentCitations(content)).toEqual([
    {
      citation: { ...book, replacement },
      blockId: 'quote',
      text: 'Exact words',
    },
    { citation: replacement, blockId: 'quote', text: 'Exact words' },
    { citation: replacement, blockId: 'heading', text: 'Linked note' },
    { citation: book, blockId: 'intro' },
  ]);
});

it('counts explicit lines across lists and mixed newline styles', () => {
  expect(
    countDocumentLines({
      type: 'doc',
      content: [
        document,
        {
          type: 'heading',
          content: [{ type: 'text', text: 'one\r\ntwo\rthree\nfour' }],
        },
        { type: 'horizontalRule' },
        { type: 'paragraph', content: [{ type: 'text' }] },
      ],
    })
  ).toBe(8);
});
