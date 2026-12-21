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

export interface BookPassageAddress {
  source: string;
  edition: string;
  kind: string;
  passage: string;
}

export const quranReferenceSource = 'quran-reference';

export interface QuranReferenceAddress {
  kind: typeof quranReferenceSource;
  surah: number;
  ayah: number;
}

export type DocumentCitationAddress =
  BookPassageAddress | QuranReferenceAddress;

export function isQuranReferenceAddress(
  address: DocumentCitationAddress
): address is QuranReferenceAddress {
  return address.kind === quranReferenceSource && 'surah' in address;
}

export interface DocumentCitation {
  address: DocumentCitationAddress;
  label: string;
}
export const documentSourceLink = 'sourceLink';

export function bookPassageKey({
  source,
  edition,
  kind,
  passage,
}: BookPassageAddress) {
  return JSON.stringify([source, edition, kind, passage]);
}

export function documentCitationKey(address: DocumentCitationAddress) {
  return isQuranReferenceAddress(address)
    ? JSON.stringify([quranReferenceSource, address.surah, address.ayah])
    : bookPassageKey(address);
}

export function documentCitations(content: DocumentNode) {
  const citations: { citation: DocumentCitation; blockId: string }[] = [];
  function visit(node: DocumentNode, blockId?: string) {
    if (
      (node.type === 'paragraph' || node.type === 'heading') &&
      typeof node.attrs?.id === 'string'
    )
      blockId = node.attrs.id;
    if (node.type === 'citation' && node.attrs && blockId)
      citations.push({
        citation: node.attrs as unknown as DocumentCitation,
        blockId,
      });
    if (blockId && node.type === 'text') {
      for (const mark of node.marks ?? []) {
        if (mark.type === documentSourceLink && mark.attrs)
          citations.push({
            citation: mark.attrs as unknown as DocumentCitation,
            blockId,
          });
      }
    }
    node.content?.forEach((child) => visit(child, blockId));
  }
  visit(content);
  return citations;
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
