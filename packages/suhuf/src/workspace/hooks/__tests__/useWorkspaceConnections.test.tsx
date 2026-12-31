import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  connectionId,
  maxConnectionTabs,
} from '../../../connections/connections';
import type { ConnectionSource, SuhufConfig } from '../../../types';
import { useWorkspaceConnections } from '../useWorkspaceConnections';

const { getPassageCitation, toastError } = vi.hoisted(() => ({
  getPassageCitation: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('../../../services/suhuf.service', () => ({ getPassageCitation }));
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({ error: toastError }),
}));

function book(source: string): ConnectionSource {
  return { kind: 'book', source, name: source };
}

function renderConnections(config: SuhufConfig) {
  const updateConfig = vi.fn(async () => {});
  const recordPosition = vi.fn();
  const { result } = renderHook(() =>
    useWorkspaceConnections({
      config,
      currentConfig: () => config,
      getLocalPosition: () => undefined,
      recordPosition,
      updateConfig,
    })
  );
  return { result, updateConfig, recordPosition };
}

describe('useWorkspaceConnections', () => {
  const position = { id: 'passage-7', uuid: 7, offset: 0 };

  it('restores a history entry at its saved passage', async () => {
    const source = book('first');
    getPassageCitation.mockResolvedValueOnce(undefined);
    const { result, updateConfig } = renderConnections({
      connectionHistory: {
        cursor: 1,
        entries: [
          { source, position },
          { source: book('second'), position: { ...position, uuid: 8 } },
        ],
      },
    });

    await act(() => result.current.navigateConnectionHistory(0));

    expect(getPassageCitation).toHaveBeenCalledWith(
      'first',
      7,
      undefined,
      undefined
    );
    expect(updateConfig).toHaveBeenCalledWith(
      expect.objectContaining({
        connectionHistory: expect.objectContaining({ cursor: 0 }),
        layout: expect.objectContaining({ bottomTab: connectionId(source) }),
      })
    );
    expect(result.current.connectionJump).toMatchObject({
      id: connectionId(source),
      position,
    });
  });

  it('leaves the current tabs and positions intact at the tab limit', () => {
    const { result, updateConfig, recordPosition } = renderConnections({
      layout: {
        connectionTabs: Array.from({ length: maxConnectionTabs }, (_, index) =>
          book(`open-${index}`)
        ),
      },
    });

    act(() => {
      expect(result.current.openConnections([book('new')], position)).toBe(
        false
      );
    });

    expect(updateConfig).not.toHaveBeenCalled();
    expect(recordPosition).not.toHaveBeenCalled();
    expect(result.current.connectionJump).toBeUndefined();
  });

  it('reports an unavailable history entry without changing workspace settings', async () => {
    getPassageCitation.mockRejectedValueOnce(new Error('Passage unavailable'));
    const { result, updateConfig } = renderConnections({
      connectionHistory: {
        cursor: 0,
        entries: [{ source: book('first'), position }],
      },
    });

    await act(() => result.current.navigateConnectionHistory(0));

    expect(toastError).toHaveBeenCalledWith({
      message: 'This history location is unavailable.',
    });
    expect(updateConfig).not.toHaveBeenCalled();
  });
});
