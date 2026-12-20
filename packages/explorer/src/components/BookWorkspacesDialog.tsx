import type { ComponentType } from 'react';
import type { IconProps } from '@muminbook/web/ui/icons/SVG';
import { WorkspaceChooserDialog } from '@muminbook/web/ui/windows/WorkspaceChooserDialog';
import { explorerScrollbarClassName } from './scrollbar/ExplorerScrollbar';

export function BookWorkspacesDialog({
  book,
  workspaces,
  loading,
  failed,
  opening,
  onSelect,
  onNew,
  onClose,
  onRetry,
  workspaceIcon,
}: {
  book: string;
  workspaces: { id: string; title: string }[];
  loading?: boolean;
  failed?: boolean;
  opening?: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  onClose: () => void;
  onRetry: () => void;
  workspaceIcon?: ComponentType<Pick<IconProps, 'dimensions'>>;
}) {
  return (
    <WorkspaceChooserDialog
      title={`Open ${book}`}
      description={
        workspaces.length
          ? 'This book is already open. Choose a Suhuf or create a new one.'
          : 'This book is no longer open in a Suhuf.'
      }
      items={workspaces}
      loading={loading}
      failed={failed}
      openingItemId={opening === 'new' ? undefined : opening}
      creating={opening === 'new'}
      onSelect={onSelect}
      onCreate={onNew}
      onClose={onClose}
      onRetry={onRetry}
      itemIcon={workspaceIcon}
      listClassName={explorerScrollbarClassName}
      itemListLabel="Suhuf workspaces"
      createLabel="Open in a new Suhuf"
      searchLabel="Search Suhuf workspaces"
      emptyText="No matching Suhuf."
      loadingText="Finding open Suhuf…"
    />
  );
}
