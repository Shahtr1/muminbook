import React, { useEffect } from 'react';
import { render, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';

let mutateMock;
let getQueryDataMock;
let toastErrorMock;

// Mock react-query
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({
    getQueryData: getQueryDataMock,
  }),
}));

// Mock update config hook
vi.mock('../useUpdateSuhufConfig', () => ({
  useUpdateSuhufConfig: () => ({
    mutate: mutateMock,
  }),
}));

// Mock toast hook
vi.mock('@muminbook/web/ui/toast/useXToast', () => ({
  useXToast: () => ({
    error: toastErrorMock,
  }),
}));

// Import after mocks
import { useOpenFile } from '../useOpenFile';

function TestComponent({ suhufId, onReady }) {
  const open = useOpenFile(suhufId);

  useEffect(() => {
    if (onReady) onReady(open);
  }, [open, onReady]);

  return null;
}

describe('useOpenFile', () => {
  beforeEach(() => {
    mutateMock = vi.fn();
    toastErrorMock = vi.fn();
    getQueryDataMock = vi.fn();
  });

  it('shows error when suhufId is missing', async () => {
    let openFn;

    render(<TestComponent suhufId={null} onReady={(fn) => (openFn = fn)} />);

    await act(async () => {
      openFn('file-1');
    });

    expect(toastErrorMock).toHaveBeenCalledWith({
      message: 'No suhuf selected',
    });

    expect(mutateMock).not.toHaveBeenCalled();
  });

  it('shows error when source is missing', async () => {
    let openFn;

    render(<TestComponent suhufId="123" onReady={(fn) => (openFn = fn)} />);

    await act(async () => {
      openFn(null);
    });

    expect(toastErrorMock).toHaveBeenCalledWith({
      message: 'No source present',
    });

    expect(mutateMock).not.toHaveBeenCalled();
  });

  it('shows error when suhuf not found in cache', async () => {
    getQueryDataMock.mockReturnValue(undefined);

    let openFn;

    render(<TestComponent suhufId="123" onReady={(fn) => (openFn = fn)} />);

    await act(async () => {
      openFn('file-1');
    });

    expect(getQueryDataMock).toHaveBeenCalledWith(['suhuf', '123']);

    expect(toastErrorMock).toHaveBeenCalledWith({
      message: 'No suhuf found with the given ID',
    });

    expect(mutateMock).not.toHaveBeenCalled();
  });

  it('shows error when suhuf has no config', async () => {
    getQueryDataMock.mockReturnValue({});

    let openFn;

    render(<TestComponent suhufId="123" onReady={(fn) => (openFn = fn)} />);

    await act(async () => {
      openFn('file-1');
    });

    expect(toastErrorMock).toHaveBeenCalledWith({
      message: 'No suhuf found with the given ID',
    });

    expect(mutateMock).not.toHaveBeenCalled();
  });

  it('recovers an empty legacy workspace into the primary pane', async () => {
    getQueryDataMock.mockReturnValue({ config: { panels: [] } });
    let openFn;
    render(<TestComponent suhufId="123" onReady={(fn) => (openFn = fn)} />);
    await act(async () => openFn('sahih'));
    expect(mutateMock).toHaveBeenCalledWith({
      panels: [
        expect.objectContaining({
          direction: 'left',
          activeTabId: 'book:sahih',
          source: 'sahih',
        }),
        expect.objectContaining({ direction: 'right', fileType: 'none' }),
      ],
    });
    expect(toastErrorMock).not.toHaveBeenCalled();
  });
});
