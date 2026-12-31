import { QuranDivisionType, suhufFileTabLimitMessage } from '@muminbook/core';
import { registerInterruptionGuard } from '@muminbook/web/navigation/interruptionGuard';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import type { SuhufConfig, SuhufPanel, SuhufTab } from '../../../types';
import { getWorkspacePanels, maxPaneTabs } from '../../workspaceTabs';
import { useWorkspacePanes } from '../useWorkspacePanes';

const { error, openFile, guardFile } = vi.hoisted(() => ({
  error: vi.fn(),
  openFile: vi.fn(),
  guardFile: vi.fn(),
}));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ error }),
}));
vi.mock('../../../hooks/useOpenFile', () => ({ useOpenFile: () => openFile }));
vi.mock('../../../hooks/useFileWorkspaceGuard', () => ({
  useFileWorkspaceGuard: () => guardFile,
}));

const book: SuhufTab = {
  id: 'book:indopak',
  fileType: 'reading',
  source: 'indopak',
};
const note: SuhufTab = {
  id: 'file:note',
  fileType: 'user',
  source: 'note',
  name: 'Notes',
};
const file = { _id: 'note', name: 'Notes', type: 'file' as const };

function pane(
  direction: SuhufPanel['direction'],
  active: boolean,
  tabs: SuhufTab[]
): SuhufPanel {
  return {
    direction,
    active,
    fileType: tabs[0]?.fileType ?? 'none',
    tabs,
    activeTabId: tabs[0]?.id ?? null,
  };
}

function setup(initial: SuhufConfig, unavailableFileIds: string[] = []) {
  let current = initial;
  const updateConfig = vi.fn((patch: SuhufConfig) => {
    current = {
      ...current,
      ...patch,
      layout: { ...current.layout, ...patch.layout },
    };
  });
  const updateReadingFile = vi.fn();
  const saveConfig = vi.fn();
  const currentConfig = () => current;
  const { result, rerender } = renderHook(() => {
    const panels = getWorkspacePanels(current);
    return useWorkspacePanes(
      { _id: 'study', title: 'Study', unavailableFileIds },
      {
        config: current,
        currentConfig,
        updateConfig,
        panels,
        activePanel: panels.find((panel) => panel.active),
        layout: current.layout ?? {},
        readingFiles: current.readingFiles ?? {},
        updateLayout: (layout) => updateConfig({ layout }),
        updateReadingFile,
        saveConfig,
        recordPosition: vi.fn(),
        recordRecitationAyah: vi.fn(),
        getPendingRecitationAyah: () => undefined,
        getLocalPosition: () => undefined,
      }
    );
  });
  return {
    result,
    rerender,
    currentConfig,
    updateConfig,
    updateReadingFile,
    saveConfig,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  guardFile.mockImplementation((_file, accept: () => void) => accept());
});

it('moves the active file, preserves its identity on rename, and closes the selected tab', () => {
  const { result, currentConfig, rerender } = setup({
    panels: [pane('left', true, [note, book]), pane('right', false, [])],
    layout: { isSplit: true },
  });
  expect(result.current.activePersonalFileId).toBe('note');
  act(() => result.current.renamePersonalFile('note', 'Study notes'));
  act(() => result.current.moveTab('left'));
  rerender();
  expect(getWorkspacePanels(currentConfig())).toEqual([
    expect.objectContaining({
      direction: 'left',
      activeTabId: book.id,
      tabs: [book],
    }),
    expect.objectContaining({
      direction: 'right',
      activeTabId: note.id,
      active: true,
      tabs: [{ ...note, name: 'Study notes' }],
    }),
  ]);
  act(() => result.current.closeTab('right', note.id));
  expect(getWorkspacePanels(currentConfig())[1]).toMatchObject({
    tabs: [],
    activeTabId: null,
  });
});

it('preserves the visible book when the active file is unavailable and toggles pane chrome independently', () => {
  const { result, currentConfig, updateReadingFile, saveConfig } = setup(
    {
      panels: [pane('left', true, [note, book]), pane('right', false, [book])],
      layout: { isSplit: true },
      fileTreeFolders: { saved: true },
    },
    ['note']
  );
  act(() => result.current.toggleLeftSidebar());
  expect(currentConfig().layout).toMatchObject({
    isLeftTabOpen: true,
    leftTab: 'library',
  });
  act(() => result.current.toggleLeftSidebar());
  act(() => result.current.toggleBottomPanel());
  expect(currentConfig().layout).toMatchObject({
    isLeftTabOpen: false,
    isBottomTabOpen: true,
  });
  const division = { divisionType: QuranDivisionType.Juz, divisionNumber: 2 };
  act(() => result.current.selectDivision('left', division));
  act(() =>
    result.current.selectDivisionFilter('right', QuranDivisionType.Surah)
  );
  expect(
    updateReadingFile.mock.calls.map(([source, edit]) => [source, edit({})])
  ).toEqual([
    ['indopak', { division, divisionFilter: QuranDivisionType.Juz }],
    ['indopak', { divisionFilter: QuranDivisionType.Surah }],
  ]);
  act(() => result.current.setFileTreeFolderExpanded('saved', true));
  expect(saveConfig).not.toHaveBeenCalled();
  act(() => result.current.setFileTreeFolderExpanded('saved', false));
  expect(saveConfig).toHaveBeenCalledExactlyOnceWith({
    fileTreeFolders: { saved: false },
  });
  act(() => result.current.setMaximizedArea('reader'));
  expect(result.current.showReadingToolbars).toBe(false);
  act(() => result.current.toggleReadingToolbars());
  expect(result.current.showReadingToolbars).toBe(true);
  act(() => result.current.setMaximizedArea('bottom-panel'));
  expect(result.current.showReadingToolbars).toBe(true);
  act(() => result.current.focusPanel('right'));
  act(() => result.current.toggleSplit());
  expect(getWorkspacePanels(currentConfig())[0].active).toBe(true);
});

it('does not open a file or switch tabs when the editor declines to leave', async () => {
  const { result, updateConfig } = setup({
    panels: [pane('left', true, [book, note])],
  });
  const unregister = registerInterruptionGuard(async () => false);
  try {
    await act(async () => result.current.openFile('sahih'));
    await act(async () => result.current.openPersonalFile(file));
    await act(async () => result.current.selectTab('left', note.id));
    expect(openFile).not.toHaveBeenCalled();
    expect(guardFile).not.toHaveBeenCalled();
    expect(updateConfig).not.toHaveBeenCalled();
  } finally {
    unregister();
  }
});

it('does not drop a tab when its destination pane is full', () => {
  const tabs = Array.from({ length: maxPaneTabs }, (_, i) => ({
    ...book,
    id: `book:${i}`,
    source: String(i),
  }));
  const { result, updateConfig } = setup({
    panels: [pane('left', true, [note]), pane('right', false, tabs)],
    layout: { isSplit: true },
  });
  act(() => result.current.moveTab('left'));
  expect(error).toHaveBeenCalledExactlyOnceWith({
    message: 'Close a tab in the other pane before moving this one.',
  });
  expect(updateConfig).not.toHaveBeenCalled();
});

it('opens an owned file once and reports the limit if no more tabs fit', async () => {
  const { result, updateConfig } = setup({
    panels: [pane('left', true, [book])],
  });
  await act(async () => result.current.openPersonalFile(file));
  expect(guardFile).toHaveBeenCalledWith(file, expect.any(Function));
  expect(updateConfig.mock.calls[0]?.[0].panels?.[0]).toMatchObject({
    activeTabId: note.id,
    tabs: [book, note],
  });

  const full = Array.from({ length: maxPaneTabs }, (_, i) => ({
    ...note,
    id: `file:${i}`,
    source: String(i),
  }));
  const limited = setup({
    panels: [pane('left', true, full), pane('right', false, full)],
    layout: { isSplit: true },
  });
  await act(async () => limited.result.current.openPersonalFile(file));
  expect(error).toHaveBeenLastCalledWith({ message: suhufFileTabLimitMessage });
  expect(limited.updateConfig).not.toHaveBeenCalled();
});
