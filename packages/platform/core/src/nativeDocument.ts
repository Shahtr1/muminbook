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

export const documentFontFamilies = [
  'Arial',
  'Verdana',
  'Georgia',
  'Times New Roman',
  'Courier New',
  'system-ui',
  'serif',
  'sans-serif',
  'monospace',
] as const;

export const documentFontSizes = [
  10, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 48,
] as const;

export function countDocumentLines(doc: DocumentNode): number {
  // Count explicit text blocks and hard breaks. Wrapping depends on the viewer.
  let lines = 0;
  const pending = [doc];
  while (pending.length) {
    const node = pending.pop()!;
    if (
      ['paragraph', 'heading', 'horizontalRule', 'hardBreak'].includes(
        node.type
      )
    )
      lines++;
    if (node.type === 'text' && node.text)
      lines += node.text.split(/\r\n|\r|\n/).length - 1;
    if (node.content) pending.push(...node.content);
  }
  return lines;
}
