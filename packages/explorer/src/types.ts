import type { Resource } from '@muminbook/web/files/types';
export type { Resource, ResourceInput } from '@muminbook/web/files/types';

// Explorer tiles also render the main entry, which has no persisted resource ID.
export type ResourceItemData = Partial<Resource> & { id?: string };

export interface ResourceActions {
  onRename?: (resource: ResourceItemData) => void;
  onMoveToTrash?: (resource: ResourceItemData) => void;
  onRestore?: (resource: ResourceItemData) => void;
  onDelete?: (resource: ResourceItemData) => void;
  onMove?: (resource: ResourceItemData) => void;
  onCopy?: (resource: ResourceItemData) => void;
}
export type ExplorerView = 'large-icons' | 'small-icons' | 'list' | 'content';
