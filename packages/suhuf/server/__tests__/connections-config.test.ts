import { describe, expect, it } from 'vitest';
import { suhufConfigSchema } from '../schemas/suhuf-config.schema.js';

const book = { kind: 'book', source: 'sahih', name: 'Saheeh International' };
describe('Connections config', () => {
  it('accepts bounded history and rejects invalid cursors and file IDs', () => {
    const entry = {
      source: book,
      position: { id: 'ayah-1', uuid: 1, offset: 0 },
    };
    expect(
      suhufConfigSchema.safeParse({
        connectionHistory: { entries: [entry], cursor: 0 },
      }).success
    ).toBe(true);
    for (const connectionHistory of [
      { entries: [entry], cursor: 1 },
      { entries: Array(51).fill(entry), cursor: 0 },
      {
        entries: [
          {
            ...entry,
            source: { kind: 'file', source: '../other', name: 'Other' },
          },
        ],
        cursor: 0,
      },
      {
        entries: [{ ...entry, matches: Array(201).fill(entry.position) }],
        cursor: 0,
      },
      { entries: [{ ...entry, visitedAt: 'not-a-time' }], cursor: 0 },
    ])
      expect(suhufConfigSchema.safeParse({ connectionHistory }).success).toBe(
        false
      );
  });
  it('preserves an explicitly empty initialized list and accepts legacy layouts', () => {
    expect(
      suhufConfigSchema.parse({ layout: { connectionTabs: [] } }).layout
        ?.connectionTabs
    ).toEqual([]);
    expect(
      suhufConfigSchema.parse({ layout: { bottomTab: 'terminal' } }).layout
        ?.connectionTabs
    ).toBeUndefined();
  });
  it('rejects duplicate sources, excessive tabs, and invalid file identities', () => {
    for (const connectionTabs of [
      [book, book],
      Array.from({ length: 6 }, (_, i) => ({ ...book, source: String(i) })),
      [{ kind: 'file', source: '../private', name: 'Note' }],
    ]) {
      expect(
        suhufConfigSchema.safeParse({ layout: { connectionTabs } }).success
      ).toBe(false);
    }
  });
});
