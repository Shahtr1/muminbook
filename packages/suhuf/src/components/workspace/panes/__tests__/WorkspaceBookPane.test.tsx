import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { suhufBookReaders } from '../../../../workspace/suhufBookReaders';
import { WorkspaceBookPane } from '../WorkspaceBookPane';
import type { BookPaneProps } from '../workspacePaneTypes';

const { useSuhufWorkspaceContext } = vi.hoisted(() => ({
  useSuhufWorkspaceContext: vi.fn(),
}));

vi.mock('../../../../workspace/hooks/useSuhufWorkspaceContext', () => ({
  useSuhufWorkspaceContext,
}));
vi.mock('../hooks/useBookPaneState', () => ({
  useBookPaneState: () => ({
    bookMarkers: { failed: false, pending: false },
    bookmarkError: false,
    isPending: false,
  }),
}));
vi.mock('../WorkspaceHadithPane', () => ({
  WorkspaceHadithPane: () => <div>Hadith reader</div>,
}));
vi.mock('../WorkspaceQuranPane', () => ({
  WorkspaceQuranPane: () => <div>Quran reader</div>,
}));

function pane(source: string): BookPaneProps {
  return {
    source,
    panel: { fileType: 'reading', source, direction: 'left', active: true },
    width: 600,
    position: undefined,
    savePosition: vi.fn(),
  };
}

it('dispatches to the readers registered by Suhuf', () => {
  useSuhufWorkspaceContext.mockReturnValue({
    bookReaderStrategies: suhufBookReaders,
  });
  const { rerender } = render(<WorkspaceBookPane {...pane('sahih-bukhari')} />);
  expect(screen.queryByText('Hadith reader')).not.toBeNull();

  rerender(<WorkspaceBookPane {...pane('indopak')} />);
  expect(screen.queryByText('Quran reader')).not.toBeNull();
});

it('renders an injected reader for a source the built-in readers do not know', () => {
  const customReader = vi.fn(() => <div>Custom book reader</div>);
  useSuhufWorkspaceContext.mockReturnValue({
    bookReaderStrategies: [...suhufBookReaders, customReader],
  });
  render(<WorkspaceBookPane {...pane('custom-book')} />);

  expect(screen.queryByText('Custom book reader')).not.toBeNull();
  expect(customReader).toHaveBeenCalledWith(
    expect.objectContaining({ source: 'custom-book' })
  );
});
