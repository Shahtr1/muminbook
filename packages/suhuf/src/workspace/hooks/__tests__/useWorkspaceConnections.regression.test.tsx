import { getDocument } from '@muminbook/web/files/resources';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { getPassageCitation } from '../../../services/suhuf.service';
import type {
  ConnectionSource,
  SuhufConfig,
  SuhufPosition,
} from '../../../types';
import {
  connectionPositionIdentity,
  positionKey,
} from '../../workspacePositionKey';
import { useWorkspaceConnections } from '../useWorkspaceConnections';

const { error } = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ error }),
}));
vi.mock('@muminbook/web/files/resources', () => ({ getDocument: vi.fn() }));
vi.mock('../../../services/suhuf.service', () => ({
  getPassageCitation: vi.fn(),
}));

const quran: ConnectionSource = {
  kind: 'book',
  source: 'indopak',
  name: 'Arabic Quran',
};
const translation: ConnectionSource = {
  kind: 'book',
  source: 'sahih',
  name: 'Translation',
};
const note: ConnectionSource = {
  kind: 'file',
  source: 'note',
  name: 'Study notes',
};
const first: SuhufPosition = { id: 'ayah-5', uuid: 5, offset: 0 };
const second: SuhufPosition = { id: 'ayah-8', uuid: 8, offset: 0 };
const positionFor = (source: ConnectionSource) =>
  positionKey(connectionPositionIdentity(source));

function setup(initial: SuhufConfig = {}) {
  let current = initial;
  const positions = new Map<string, SuhufPosition>();
  const updateConfig = vi.fn((patch: SuhufConfig) => {
    current = {
      ...current,
      ...patch,
      layout: { ...current.layout, ...patch.layout },
      positions: { ...current.positions, ...patch.positions },
      connectionTargets: {
        ...current.connectionTargets,
        ...patch.connectionTargets,
      },
    };
  });
  const recordPosition = vi.fn((key: string, value: SuhufPosition) => {
    positions.set(key, value);
  });
  const currentConfig = () => current;
  const { result } = renderHook(() =>
    useWorkspaceConnections({
      config: current,
      currentConfig,
      updateConfig,
      recordPosition,
      getLocalPosition: (key) => positions.get(key),
    })
  );
  return { currentConfig, result, recordPosition, updateConfig };
}

beforeEach(() => vi.resetAllMocks());

it('opens the selected passage with a shared cursor and remembers the live previous position', () => {
  const { result, currentConfig, recordPosition } = setup();
  act(() => {
    expect(
      result.current.openConnections(
        [quran, translation],
        first,
        [],
        [first, second]
      )
    ).toBe(true);
  });
  expect(currentConfig().layout).toMatchObject({
    connectionTabs: [quran, translation],
    bottomTab: 'book:indopak',
    isBottomTabOpen: true,
  });
  expect(currentConfig().connectionTargets).toEqual({
    [positionFor(quran)]: { kind: 'book', uuid: 5 },
    [positionFor(translation)]: { kind: 'book', uuid: 5 },
  });
  expect(result.current.connectionMatches).toMatchObject({
    activeIndex: 0,
    positions: [first, second],
  });
  recordPosition(positionFor(quran), { ...first, offset: 70 });
  act(() => result.current.selectConnectionSource('book:sahih'));
  expect(
    currentConfig().connectionHistory?.entries.map(({ source, position }) => [
      source.source,
      position.offset,
    ])
  ).toEqual([
    ['indopak', 70],
    ['sahih', 0],
  ]);
  expect(result.current.connectionMatches).toBeUndefined();
});

it('keeps the layout and history intact when tabs are full, then replaces only the chosen tab', () => {
  const tabs: ConnectionSource[] = [
    quran,
    translation,
    ...['one', 'two', 'three'].map((source): ConnectionSource => ({
      kind: 'file',
      source,
      name: source,
    })),
  ];
  const { result, currentConfig, updateConfig, recordPosition } = setup({
    layout: { connectionTabs: tabs },
  });
  const anchored = { id: 'block-paragraph', word: 11, offset: 0 };
  expect(result.current.openConnections([], first)).toBe(false);
  expect(result.current.openConnections([note], anchored)).toBe(false);
  expect(updateConfig).not.toHaveBeenCalled();
  expect(recordPosition).not.toHaveBeenCalled();
  act(() => {
    expect(
      result.current.openConnections([note], anchored, ['file:three'])
    ).toBe(true);
  });
  expect(currentConfig().layout?.connectionTabs).toEqual([
    ...tabs.slice(0, 4),
    note,
  ]);
  expect(currentConfig().connectionTargets?.[positionFor(note)]).toEqual({
    kind: 'file',
    blockId: 'paragraph',
    offset: 11,
  });
  expect(result.current.connectionJump).toMatchObject({
    id: 'file:note',
    position: anchored,
  });
});

it('does not move history to an edited Document anchor and verifies the Hadith edition when returning', async () => {
  const hadith: ConnectionSource = {
    kind: 'book',
    source: 'sahih-bukhari',
    name: 'Hadith',
  };
  const target = { id: 'hadith-ar-17', uuid: 17, offset: 50 };
  const entries = [
    { source: note, position: { id: 'block-missing', word: 6, offset: 0 } },
    { source: hadith, position: target },
    { source: quran, position: first },
  ];
  vi.mocked(getDocument).mockResolvedValue({
    schemaVersion: 1,
    revision: 2,
    content: { type: 'doc' },
  });
  const { result, currentConfig, updateConfig } = setup({
    connectionHistory: { entries, cursor: 2 },
  });
  await act(() => result.current.navigateConnectionHistory(0));
  expect(updateConfig).not.toHaveBeenCalled();
  expect(error).toHaveBeenCalledExactlyOnceWith({
    message: 'This history location is unavailable.',
  });

  await act(() => result.current.navigateConnectionHistory(1));
  expect(getPassageCitation).toHaveBeenCalledExactlyOnceWith(
    hadith.source,
    17,
    undefined,
    'ar'
  );
  expect(currentConfig().connectionHistory?.cursor).toBe(1);
  expect(result.current.connectionJump?.position).toEqual(target);
});

it('does not let an older History request override a more recent destination', async () => {
  const entries = [
    { source: quran, position: first },
    { source: translation, position: second },
  ];
  const pending =
    Promise.withResolvers<Awaited<ReturnType<typeof getPassageCitation>>>();
  const citation = {
    uuid: 8,
    title: 'Translation',
    files: [],
    citation: {
      label: 'Passage 8',
      address: {
        kind: 'ayah',
        source: translation.source,
        edition: 'fixture',
        passage: '8',
      },
    },
  };
  vi.mocked(getPassageCitation)
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(citation);
  const { result, currentConfig, updateConfig } = setup({
    connectionHistory: { entries, cursor: 0 },
  });
  const old = result.current.navigateConnectionHistory(0);
  await act(() => result.current.navigateConnectionHistory(1));
  pending.resolve(citation);
  await old;
  expect(updateConfig).toHaveBeenCalledOnce();
  expect(currentConfig().layout?.bottomTab).toBe('book:sahih');
});
