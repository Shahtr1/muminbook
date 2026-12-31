import { expect, it } from 'vitest';
import {
  hasOpenRecitationSource,
  hasRecitableQuranTab,
} from '../recitationSource';
import type { SuhufPanel } from '../../types';

it('recognizes an inactive Quran tab as a valid playback owner and rejects a closed or foreign tab', () => {
  const pane: SuhufPanel = {
    direction: 'left',
    active: true,
    fileType: 'user',
    activeTabId: 'notes',
    tabs: [
      { id: 'notes', fileType: 'user', source: 'notes' },
      { id: 'book:indopak', fileType: 'reading', source: 'indopak' },
    ],
  };
  expect(hasRecitableQuranTab([pane])).toBe(true);
  expect(hasOpenRecitationSource([pane], 'study', 'study:book:indopak')).toBe(
    true
  );
  expect(hasOpenRecitationSource([pane], 'study', 'other:book:indopak')).toBe(
    false
  );
  expect(hasOpenRecitationSource([pane], 'study', 'study:notes')).toBe(false);
  expect(
    hasOpenRecitationSource(
      [{ ...pane, tabs: [pane.tabs![0]] }],
      'study',
      'study:book:indopak'
    )
  ).toBe(false);
  expect(
    hasRecitableQuranTab([
      {
        ...pane,
        tabs: [{ id: 'translation', fileType: 'reading', source: 'sahih' }],
      },
    ])
  ).toBe(false);
});
