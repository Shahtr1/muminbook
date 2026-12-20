import { describe, expect, it } from 'vitest';
import { suhufConfigSchema } from '../schemas/suhuf-config.schema.js';

const book = { kind: 'book', source: 'sahih', name: 'Saheeh International' };
describe('Connections config', () => {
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
