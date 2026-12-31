import {
  suhufFileTabLimitMessage,
  type DocumentCitation,
} from '@muminbook/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { getFileWorkspace } from '../../../services/suhuf.service';
import type {
  SourceLinkRequest,
  Suhuf,
  SuhufConfig,
  SuhufPanel,
} from '../../../types';
import { getWorkspacePanels, maxPaneTabs } from '../../workspaceTabs';
import { useWorkspaceCitations } from '../useWorkspaceCitations';

vi.mock('../../../services/suhuf.service', () => ({
  getFileWorkspace: vi.fn(),
}));

const note = { _id: 'note', name: 'Study notes', type: 'file' as const };
const citation: DocumentCitation = {
  label: 'Source notes',
  address: { kind: 'document', fileId: 'source' },
};

const panel = (
  direction: SuhufPanel['direction'],
  tabs: SuhufPanel['tabs'] = []
): SuhufPanel => ({
  direction,
  tabs,
  active: direction === 'left',
  fileType: tabs[0]?.fileType ?? 'none',
  activeTabId: tabs[0]?.id ?? null,
});

function setup(config?: SuhufConfig) {
  const client = new QueryClient();
  const workspace: Suhuf = { _id: 'study', title: 'Study', config };
  const key = ['suhuf', workspace._id];
  client.setQueryData(key, workspace);
  const currentConfig = () => client.getQueryData<Suhuf>(key)?.config;
  const updateConfig = vi.fn(
    async (patch: SuhufConfig, _saveImmediately: boolean) => {
      client.setQueryData(key, {
        ...workspace,
        config: { ...currentConfig(), ...patch },
      });
    }
  );
  const setConnectionPopoverOpen = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () =>
      useWorkspaceCitations(
        workspace,
        { currentConfig, updateConfig },
        setConnectionPopoverOpen
      ),
    { wrapper }
  );
  return { result, currentConfig, updateConfig, setConnectionPopoverOpen };
}

beforeEach(() =>
  vi.mocked(getFileWorkspace).mockReset().mockResolvedValue(null)
);

it('opens notes opposite the source and consumes the exact quotation request only once', async () => {
  const { result, currentConfig } = setup({
    panels: [
      panel('left', [
        { id: 'book:indopak', fileType: 'reading', source: 'indopak' },
      ]),
      panel('right'),
    ],
  });
  const { signal } = new AbortController();
  await act(() =>
    result.current.openCitationDocument(
      note,
      citation,
      'left',
      signal,
      'Exact selection'
    )
  );
  expect(getFileWorkspace).toHaveBeenCalledWith(note._id, signal);
  expect(currentConfig()?.layout?.isSplit).toBe(true);
  expect(
    getWorkspacePanels(currentConfig()).map(({ activeTabId }) => activeTabId)
  ).toEqual(['book:indopak', 'file:note']);
  const insertion = result.current.pendingCitation!;
  expect(insertion).toEqual({
    file: note._id,
    citation,
    quotation: 'Exact selection',
    placement: 'end',
  });
  act(() => {
    expect(result.current.takeCitation({ ...insertion })).toBe(false);
    expect(result.current.takeCitation(insertion)).toBe(true);
    expect(result.current.takeCitation(insertion)).toBe(false);
  });
  expect(result.current.pendingCitation).toBeUndefined();

  await act(() =>
    result.current.openCitationDocument(note, citation, 'left', signal)
  );
  expect(result.current.pendingCitation?.placement).toBe('cursor');
});

it('rejects notes open in another workspace and never writes a tab for an aborted lookup', async () => {
  const { result, updateConfig } = setup();
  vi.mocked(getFileWorkspace).mockResolvedValueOnce({
    suhufId: 'other',
    title: 'Research',
  });
  const controller = new AbortController();
  await expect(
    result.current.openCitationDocument(
      note,
      citation,
      'right',
      controller.signal
    )
  ).rejects.toThrow('already open in another Suhuf');
  const opening = result.current.openCitationDocument(
    note,
    citation,
    'right',
    controller.signal
  );
  controller.abort();
  await expect(opening).rejects.toMatchObject({ name: 'AbortError' });
  expect(updateConfig).not.toHaveBeenCalled();
  expect(result.current.pendingCitation).toBeUndefined();
});

it('keeps a full workspace intact and does not queue an insertion when a tab fails to appear', async () => {
  const full = (direction: SuhufPanel['direction']) =>
    panel(
      direction,
      Array.from({ length: maxPaneTabs }, (_, index) => ({
        id: `file:${direction}-${index}`,
        fileType: 'user',
        source: `${direction}-${index}`,
      }))
    );
  const { result, updateConfig } = setup({
    layout: { isSplit: true },
    panels: [full('left'), full('right')],
  });
  const { signal } = new AbortController();
  await expect(
    result.current.openCitationDocument(note, citation, 'left', signal)
  ).rejects.toThrow(suhufFileTabLimitMessage);
  expect(updateConfig).not.toHaveBeenCalled();

  const empty = setup();
  empty.updateConfig.mockResolvedValueOnce(undefined);
  await expect(
    empty.result.current.openCitationDocument(note, citation, 'right', signal)
  ).rejects.toThrow('The Document could not be opened');
  expect(empty.result.current.pendingCitation).toBeUndefined();
});

it('cancels the previous selection and only discards selections owned by the closing document', () => {
  const { result, setConnectionPopoverOpen } = setup();
  const select = (file: string): SourceLinkRequest => ({
    file,
    kind: 'document',
    direction: 'left',
    text: 'Selection',
    finish: vi.fn(),
  });
  const first = select('first');
  const second = select('second');
  act(() => result.current.beginSourceLink(first));
  act(() => result.current.beginSourceLink(second));
  expect(first.finish).toHaveBeenCalledExactlyOnceWith(undefined);
  act(() => result.current.discardSourceLink(first.file));
  expect(result.current.sourceLink).toBe(second);
  act(() => result.current.finishSourceLink(citation));
  expect(second.finish).toHaveBeenCalledExactlyOnceWith(citation);
  act(() => result.current.beginSourceLink(first));
  act(() => result.current.discardSourceLink(first.file));
  expect(result.current.sourceLink).toBeUndefined();
  expect(first.finish).toHaveBeenCalledTimes(1);
  expect(setConnectionPopoverOpen.mock.calls).toEqual([
    [false],
    [false],
    [false],
  ]);
});
