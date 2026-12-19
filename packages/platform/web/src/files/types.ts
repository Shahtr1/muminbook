export interface ResourceInput {
  name: string;
  type: 'folder' | 'file';
  path: string;
  fileUrl?: string;
  contentType?: string;
  fileFormat?: 'document';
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
