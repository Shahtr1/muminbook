export interface ResourceInput {
  name: string;
  type: 'folder' | 'file';
  path: string;
  fileUrl?: string;
  contentType?: string;
}

export interface Resource extends ResourceInput {
  _id: string;
  parent?: string | null;
  pinned: boolean;
  deleted: boolean;
  deletedAt?: string;
  accessedAt?: string;
  createdAt: string;
  updatedAt: string;
  empty?: boolean;
}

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
