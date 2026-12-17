import { expect, it } from 'vitest';
import { buildSahihDataset } from '../services/sync-sahih.service.js';

const canonical = [
  { uuid: 1, surahId: 1, sno: 1 },
  { uuid: 2, surahId: 1, sno: 2 },
];
const first = {
  resource_content_id: 20,
  verse_id: 1,
  verse_key: '1:1',
  text: 'Text<sup foot_note=312379>1</sup> continues.',
  foot_notes: [{ id: 312379, text: 'Translator footnote' }],
};
const second = {
  ...first,
  verse_id: 2,
  verse_key: '1:2',
  text: 'Another ayah.',
  foot_notes: [],
};

it('orders the translated ayat and preserves the supplier text and footnotes', () => {
  expect(buildSahihDataset([second, first], canonical)).toEqual([
    {
      uuid: 1,
      text: 'Text continues.',
      sourceText: first.text,
      footnotes: [
        { id: 312379, text: 'Translator footnote', marker: '1', offset: 4 },
      ],
    },
    { uuid: 2, text: second.text, sourceText: second.text, footnotes: [] },
  ]);
});

it.each([
  [first],
  [first, first],
  [first, { ...second, verse_key: '2:2' }],
  [first, { ...second, text: '  ' }],
  [{ ...first, foot_notes: [] }, second],
  [{ ...first, resource_content_id: 19 }, second],
])('rejects invalid snapshot rows %#', (...rows) => {
  expect(() => buildSahihDataset(rows, canonical)).toThrow();
});
