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
  BookPassageAddress | QuranReferenceAddress | DocumentAddress;

export interface DocumentAddress {
  kind: 'document';
  fileId: string;
  location?: { blockId: string; offset: number; before: string; after: string };
}

export function isDocumentAddress(
  address: DocumentCitationAddress
): address is DocumentAddress {
  return address.kind === 'document' && 'fileId' in address;
}

export function documentBlock(
  content: DocumentNode,
  blockId: string
): DocumentNode | undefined {
  if (
    (content.type === 'paragraph' || content.type === 'heading') &&
    content.attrs?.id === blockId
  )
    return content;
  for (const child of content.content ?? []) {
    const found = documentBlock(child, blockId);
    if (found) return found;
  }
}

export function documentBlockText(node: DocumentNode): string {
  if (node.type === 'text') return node.text ?? '';
  if (node.type === 'hardBreak') return '\n';
  if (node.type === 'citation') return '\ufffc';
  return (node.content ?? []).map(documentBlockText).join('');
}

export function documentLocationMatches(
  content: DocumentNode,
  location: NonNullable<DocumentAddress['location']>
) {
  const block = documentBlock(content, location.blockId);
  if (!block) return false;
  const text = documentBlockText(block);
  return (
    Number.isInteger(location.offset) &&
    location.offset >= 0 &&
    location.offset <= text.length &&
    text.slice(
      Math.max(0, location.offset - location.before.length),
      location.offset
    ) === location.before &&
    text.slice(location.offset, location.offset + location.after.length) ===
      location.after
  );
}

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
  if (isDocumentAddress(address))
    return JSON.stringify([
      'document',
      address.fileId,
      address.location?.blockId ?? null,
    ]);
  return isQuranReferenceAddress(address)
    ? JSON.stringify([quranReferenceSource, address.surah, address.ayah])
    : bookPassageKey(address);
}

export function documentCitations(content: DocumentNode): {
  citation: DocumentCitation;
  blockId: string;
  text?: string;
}[] {
  const citations: {
    citation: DocumentCitation;
    blockId: string;
    text?: string;
  }[] = [];
  function visit(node: DocumentNode, blockId?: string) {
    if (node.type === 'quotation' && node.attrs) {
      const paragraph = node.content?.[0];
      if (typeof paragraph?.attrs?.id === 'string') {
        citations.push({
          citation: node.attrs as unknown as DocumentCitation,
          blockId: paragraph.attrs.id,
          text: documentBlockText(paragraph),
        });
        if (node.attrs.replacement)
          citations.push({
            citation: node.attrs.replacement as DocumentCitation,
            blockId: paragraph.attrs.id,
            text: documentBlockText(paragraph),
          });
      }
    }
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
            text: node.text,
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

export const documentTextColors = [
  { value: 'red', label: 'Red', light: '#b42318', dark: '#ffb4ab' },
  { value: 'orange', label: 'Orange', light: '#9a3412', dark: '#fdba74' },
  { value: 'green', label: 'Green', light: '#166534', dark: '#86efac' },
  { value: 'blue', label: 'Blue', light: '#1d4ed8', dark: '#93c5fd' },
  { value: 'purple', label: 'Purple', light: '#7e22ce', dark: '#d8b4fe' },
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
