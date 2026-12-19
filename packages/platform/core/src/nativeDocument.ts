export interface DocumentNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocumentNode[];
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  text?: string;
}

export interface NativeDocument {
  schemaVersion: 1;
  revision: number;
  content: DocumentNode;
}
