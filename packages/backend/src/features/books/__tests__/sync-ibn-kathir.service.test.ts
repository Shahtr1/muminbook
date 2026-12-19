import { expect, it } from 'vitest';
import { buildIbnKathirDataset } from '../services/sync-ibn-kathir.service.js';

const canonical = [1, 2, 3, 4].map((uuid) => ({ uuid, surahId: 1, sno: uuid }));
const row = (ayah: number, text: string, end = ayah) => ({
  id: 100 + ayah,
  resource_content_id: 169,
  verse_id: ayah,
  verse_key: `1:${ayah}`,
  start_verse_id: ayah,
  end_verse_id: end,
  group_verse_key_from: `1:${ayah}`,
  group_verse_key_to: `1:${end}`,
  group_verses_count: end - ayah + 1,
  text,
});

it('retains each commentary passage once and represents a genuine gap', () => {
  const text = '<h2>Commentary</h2><p>The supplied text.</p>';
  expect(
    buildIbnKathirDataset(
      [row(4, ''), row(2, ''), row(1, text, 3), row(3, '')],
      canonical
    )
  ).toEqual([
    { uuid: 1, endUuid: 3, from: '1:1', to: '1:3', passageId: 101, text },
    { uuid: 4, endUuid: 4, from: '1:4', to: '1:4', text: '' },
  ]);
});

it('rejects incomplete and overlapping snapshots', () => {
  expect(() =>
    buildIbnKathirDataset([row(1, 'Commentary')], canonical)
  ).toThrow('snapshot is incomplete');
  expect(() =>
    buildIbnKathirDataset(
      [
        row(1, 'First commentary', 2),
        row(2, 'Second commentary'),
        row(3, ''),
        row(4, ''),
      ],
      canonical
    )
  ).toThrow('Overlapping Ibn Kathir coverage');
});
