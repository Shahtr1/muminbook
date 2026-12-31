import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DesignProvider } from '../../theme/DesignProvider';
import {
  WorkspaceChooserDialog,
  type WorkspaceChooserDialogProps,
} from '../WorkspaceChooserDialog';

const base: WorkspaceChooserDialogProps = {
  title: 'Open source',
  description: 'Choose a workspace.',
  items: [{ id: 'first', title: 'Study notes' }],
  itemListLabel: 'Workspaces',
  createLabel: 'Create workspace',
  searchLabel: 'Search workspaces',
  emptyText: 'No match',
  loadingText: 'Finding workspaces',
  onSelect: vi.fn(),
  onCreate: vi.fn(),
  onClose: vi.fn(),
  onRetry: vi.fn(),
};

it('exposes labelled selection, create and cancel actions using the shared dialog', async () => {
  const onSelect = vi.fn(),
    onCreate = vi.fn(),
    onClose = vi.fn();
  render(
    <DesignProvider>
      <WorkspaceChooserDialog
        {...base}
        onSelect={onSelect}
        onCreate={onCreate}
        onClose={onClose}
      />
    </DesignProvider>
  );
  expect(
    screen.getByRole('dialog', { name: 'Open source' })
  ).toBeInTheDocument();
  await act(async () =>
    fireEvent.click(screen.getByRole('button', { name: 'Go to Study notes' }))
  );
  expect(onSelect).toHaveBeenCalledWith('first');
  await act(async () =>
    fireEvent.click(screen.getByRole('button', { name: 'Create workspace' }))
  );
  expect(onCreate).toHaveBeenCalledOnce();
  await act(async () =>
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  );
  expect(onClose).toHaveBeenCalledOnce();
});

it('searches a long list and restores short lists without keeping a hidden filter', async () => {
  const { rerender } = render(
    <DesignProvider>
      <WorkspaceChooserDialog
        {...base}
        items={Array.from({ length: 10 }, (_, i) => ({
          id: String(i),
          title: `Study ${i}`,
        }))}
      />
    </DesignProvider>
  );
  await act(async () =>
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Search workspaces' }),
      { target: { value: 'Study 9' } }
    )
  );
  expect(screen.getAllByRole('listitem')).toHaveLength(1);
  rerender(
    <DesignProvider>
      <WorkspaceChooserDialog {...base} />
    </DesignProvider>
  );
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Go to Study notes' })
  ).toBeInTheDocument();
});

it('keeps loading, failed and opening states distinct and prevents duplicate actions', async () => {
  const onRetry = vi.fn();
  const { rerender } = render(
    <DesignProvider>
      <WorkspaceChooserDialog {...base} loading />
    </DesignProvider>
  );
  expect(screen.getByRole('status')).toHaveTextContent('Finding workspaces');
  expect(
    screen.getByRole('button', { name: 'Create workspace' })
  ).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled();
  rerender(
    <DesignProvider>
      <WorkspaceChooserDialog {...base} failed onRetry={onRetry} />
    </DesignProvider>
  );
  await act(async () =>
    fireEvent.click(screen.getByRole('button', { name: 'Retry loading text' }))
  );
  expect(onRetry).toHaveBeenCalledOnce();
  rerender(
    <DesignProvider>
      <WorkspaceChooserDialog {...base} openingItemId="first" />
    </DesignProvider>
  );
  expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Create workspace' })
  ).toBeDisabled();
});
