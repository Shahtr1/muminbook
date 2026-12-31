import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Resource } from '../../../files/types';
import { AppearanceProvider } from '../../theme/appearance/AppearanceProvider';
import { FileTree, type FileTreeFolderContentsProps } from '../FileTree';

const resource = {
  path: 'my-files',
  pinned: false,
  deleted: false,
  createdAt: '',
  updatedAt: '',
};
const notes: Resource = {
  ...resource,
  _id: 'notes',
  type: 'file',
  name: 'Study notes.txt',
};
const folderName = 'Quran (notes)';
const folderPath = `my-files/${encodeURIComponent(folderName)}`;
const directories: Record<string, Resource[]> = {
  'my-files': [
    { ...resource, _id: 'folder', type: 'folder', name: folderName },
    {
      ...resource,
      _id: 'hidden',
      type: 'folder',
      name: 'lost+found',
      empty: true,
    },
    notes,
  ],
  [folderPath]: [{ ...notes, _id: 'outline', name: 'Outline.txt' }],
};

const tracked = vi.fn();
function FolderContents({ path, children }: FileTreeFolderContentsProps) {
  tracked(path);
  return children({ resources: directories[path ?? ''] ?? [] });
}

function App({ children }: { children: ReactNode }) {
  return (
    <ChakraProvider value={defaultSystem}>
      <AppearanceProvider>{children}</AppearanceProvider>
    </ChakraProvider>
  );
}

afterEach(() => {
  cleanup();
  tracked.mockClear();
});

describe('shared file tree', () => {
  it('shows root entries immediately when the root row is hidden', async () => {
    const select = vi.fn();
    render(
      <App>
        <FileTree
          showRoot={false}
          FolderContents={FolderContents}
          onSelectFile={select}
        />
      </App>
    );

    expect(
      screen.queryByRole('button', { name: 'My Files' })
    ).not.toBeInTheDocument();
    expect(tracked).not.toHaveBeenCalledWith(folderPath);
    fireEvent.click(screen.getByRole('button', { name: 'Study notes.txt' }));
    expect(select).toHaveBeenCalledWith(notes, 'my-files');
    fireEvent.click(
      screen.getByRole('button', { name: `Expand ${folderName}` })
    );
    expect(
      await screen.findByRole('button', { name: 'Outline.txt' })
    ).toBeVisible();
  });

  it('fetches nested folders after expanding and restores the selected file on reopening', async () => {
    const select = vi.fn();
    const tree = render(
      <App>
        <FileTree FolderContents={FolderContents} onSelectFile={select} />
      </App>
    );
    expect(tracked).toHaveBeenCalledWith('my-files');
    fireEvent.click(screen.getByRole('button', { name: 'My Files' }));
    expect(screen.queryByText('lost+found')).not.toBeInTheDocument();
    expect(tracked).not.toHaveBeenCalledWith(folderPath);
    fireEvent.click(
      await screen.findByRole('button', { name: `Expand ${folderName}` })
    );
    expect(tracked).toHaveBeenCalledWith(folderPath);
    fireEvent.click(await screen.findByRole('button', { name: 'Outline.txt' }));
    expect(select).toHaveBeenCalledWith(
      expect.objectContaining({ _id: 'outline' }),
      folderPath
    );
    tree.rerender(
      <App>
        <FileTree
          FolderContents={FolderContents}
          activeFileId="outline"
          onSelectFile={select}
        />
      </App>
    );
    expect(screen.getByRole('button', { name: 'Outline.txt' })).toHaveAttribute(
      'aria-current',
      'true'
    );
    fireEvent.click(
      screen.getByRole('button', { name: `Collapse ${folderName}` })
    );
    expect(
      screen.getByRole('button', { name: `Expand ${folderName}` })
    ).toHaveAttribute('aria-expanded', 'false');
  });

  it('reveals the active folder, encodes its path, and omits files in folders-only mode', () => {
    const select = vi.fn();
    render(
      <App>
        <FileTree
          FolderContents={FolderContents}
          activePath={folderPath}
          showFiles={false}
          onSelectFolder={select}
        />
      </App>
    );
    const folder = screen.getByRole('button', { name: folderName });
    expect(folder).toHaveAttribute('aria-current', 'location');
    fireEvent.click(folder);
    expect(select).toHaveBeenCalledWith(folderPath);
    expect(screen.queryByText('Outline.txt')).not.toBeInTheDocument();
    expect(screen.queryByText('Study notes.txt')).not.toBeInTheDocument();
  });

  it('reveals the active file even when its parent was saved as collapsed', () => {
    const onChange = vi.fn();
    render(
      <App>
        <FileTree
          showRoot={false}
          FolderContents={FolderContents}
          activeFileId="outline"
          revealPath={folderPath}
          folderExpansion={{ states: { folder: false }, onChange }}
        />
      </App>
    );
    expect(
      screen.getByRole('button', { name: `Expand ${folderName}` })
    ).toHaveAttribute('aria-expanded', 'false');
    expect(tracked).toHaveBeenCalledWith(folderPath);
    expect(onChange).toHaveBeenCalledWith('folder', true);
  });

  it('saves an automatically revealed folder when there is no saved state', () => {
    const onChange = vi.fn();
    render(
      <App>
        <FileTree
          showRoot={false}
          FolderContents={FolderContents}
          activeFileId="outline"
          revealPath={folderPath}
          folderExpansion={{ onChange }}
          onSelectFile={vi.fn()}
        />
      </App>
    );
    expect(onChange).toHaveBeenCalledExactlyOnceWith('folder', true);
    expect(screen.getByRole('button', { name: 'Outline.txt' })).toHaveAttribute(
      'aria-current',
      'true'
    );
  });

  it('shows a folder loading error while keeping file selection optional', () => {
    function OfflineFolder({ children }: FileTreeFolderContentsProps) {
      return children({ resources: [notes], isError: true });
    }
    render(
      <App>
        <FileTree
          FolderContents={OfflineFolder}
          activePath="custom"
          rootPath="custom"
        />
      </App>
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      /couldn.t load this folder/i
    );
    expect(screen.getByText('Study notes.txt')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Study notes.txt' })
    ).not.toBeInTheDocument();
  });
});
