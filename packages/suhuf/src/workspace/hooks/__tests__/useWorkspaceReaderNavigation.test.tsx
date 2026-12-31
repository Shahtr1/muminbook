import { registerInterruptionGuard } from '@muminbook/web/navigation/interruptionGuard';
import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { SuhufConfig, SuhufPanel, SuhufTab } from '../../../types';
import { positionKey } from '../../workspacePositionKey';
import { useWorkspaceReaderNavigation } from '../useWorkspaceReaderNavigation';

vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ error: vi.fn() }),
}));

const workspace = { _id: 'study', title: 'Study' };
const surahs = [7, 286].map((totalAyat, index) => ({
  _id: String(index + 1),
  uuid: index + 1,
  totalAyat,
  name: '',
  meaning: '',
  transliteration: '',
  revelationPlace: '',
}));
const arabic: SuhufTab = {
  id: 'book:indopak',
  fileType: 'reading',
  source: 'indopak',
};
const translation: SuhufTab = {
  id: 'book:sahih',
  fileType: 'reading',
  source: 'sahih',
};
const hadith: SuhufTab = {
  id: 'book:sahih-bukhari',
  fileType: 'reading',
  source: 'sahih-bukhari',
};
const pane = (
  direction: SuhufPanel['direction'],
  active: SuhufTab
): SuhufPanel => ({
  direction,
  active: direction === 'left',
  fileType: 'reading',
  source: active.source,
  activeTabId: active.id,
  tabs: [active],
});

function setup(config: SuhufConfig) {
  let current = config;
  const recordPosition = vi.fn();
  const updateConfig = vi.fn((patch: SuhufConfig) => {
    current = {
      ...current,
      ...patch,
      layout: { ...current.layout, ...patch.layout },
    };
  });
  const { result } = renderHook(() =>
    useWorkspaceReaderNavigation(
      { suhuf: workspace, surahs },
      {
        currentConfig: () => current,
        updateConfig,
        recordPosition,
      }
    )
  );
  return { result, recordPosition, updateConfig };
}

afterEach(() => document.body.replaceChildren());

it('reopens the hidden pane for the originating Quran tab without changing the other book', () => {
  const { result, updateConfig, recordPosition } = setup({
    panels: [pane('left', arabic), pane('right', translation)],
    layout: { isSplit: false },
  });
  const origin = `study:${translation.id}`;
  expect(result.current.canNavigateToAyah(origin, 2, 3)).toBe(true);
  expect(result.current.canNavigateToAyah(origin, 1, 8)).toBe(false);
  expect(
    result.current.canNavigateToAyah(`other:${translation.id}`, 1, 1)
  ).toBe(false);
  act(() => result.current.navigateToAyah(origin, 2, 3));

  expect(updateConfig).toHaveBeenCalledExactlyOnceWith({
    layout: { isSplit: true },
    panels: [
      expect.objectContaining({
        direction: 'left',
        active: false,
        activeTabId: arabic.id,
      }),
      expect.objectContaining({
        direction: 'right',
        active: true,
        activeTabId: translation.id,
      }),
    ],
  });
  expect(recordPosition).toHaveBeenCalledExactlyOnceWith(
    positionKey(['reading', 'sahih', 'surah', 1]),
    { id: 'ayah-10', uuid: 10, offset: 0 }
  );
  expect(result.current.readerJump).toMatchObject({
    direction: 'right',
    tabId: translation.id,
    uuid: 10,
  });
});

it('scrolls a rendered ayah in the originating pane and ignores incompatible playback sources', () => {
  const { result, updateConfig, recordPosition } = setup({
    panels: [pane('left', arabic), pane('right', hadith)],
    layout: { isSplit: true },
  });
  document.body.innerHTML =
    '<div data-suhuf-pane="left"><span data-reading-passage-uuid="2"></span></div>';
  const scroll = vi.fn();
  Object.assign(document.querySelector('span')!, { scrollIntoView: scroll });
  expect(result.current.canNavigateToAyah(`study:${hadith.id}`, 1, 1)).toBe(
    false
  );
  act(() => result.current.navigateToAyah(`study:${hadith.id}`, 1, 1));
  expect(recordPosition).not.toHaveBeenCalled();

  act(() => result.current.navigateToAyah(`study:${arabic.id}`, 1, 2));
  expect(scroll).toHaveBeenCalledExactlyOnceWith({
    block: 'start',
    inline: 'nearest',
  });
  expect(recordPosition).toHaveBeenCalledOnce();
  expect(updateConfig).not.toHaveBeenCalled();
  expect(result.current.readerJump).toBeUndefined();
});

it('keeps the latest annotation jump when an earlier reader finishes late', () => {
  const { result, recordPosition } = setup({
    panels: [pane('left', arabic), pane('right', hadith)],
    layout: { isSplit: true },
  });
  const annotation = {
    section: 'explanation' as const,
    selectedText: 'source wording',
    textOffset: 25,
  };
  const target = { id: 'hadith-ar-17', uuid: 17, offset: 40 };
  act(() =>
    result.current.navigateToBookPassage(hadith.source!, target, annotation)
  );
  const oldRevision = result.current.readerJump!.revision;
  const latest = { ...target, id: 'hadith-ar-18', uuid: 18 };
  act(() =>
    result.current.navigateToBookPassage(hadith.source!, latest, annotation)
  );
  act(() => result.current.clearReaderJump(oldRevision));
  expect(result.current.readerJump).toMatchObject({
    tabId: hadith.id,
    position: latest,
    annotation,
  });
  expect(recordPosition).toHaveBeenLastCalledWith(
    positionKey(['reading', hadith.source, 'surah', 1]),
    latest,
    true
  );
  act(() =>
    result.current.clearReaderJump(result.current.readerJump!.revision)
  );
  expect(result.current.readerJump).toBeUndefined();
});

it('preserves open tabs and the reading position when the editor blocks navigation', async () => {
  const { result, updateConfig, recordPosition } = setup({
    panels: [pane('left', arabic)],
  });
  const guard = vi.fn(async () => false);
  const unregister = registerInterruptionGuard(guard);
  try {
    await act(async () =>
      result.current.navigateToBookPassage(translation.source!, {
        id: 'ayah-19',
        uuid: 19,
        offset: 0,
      })
    );
    expect(guard).toHaveBeenCalledOnce();
    expect(updateConfig).not.toHaveBeenCalled();
    expect(recordPosition).not.toHaveBeenCalled();
    expect(result.current.readerJump).toBeUndefined();
  } finally {
    unregister();
  }
});
