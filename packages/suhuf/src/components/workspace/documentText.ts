import type { DocumentNode } from '@muminbook/core';

export function documentText(node: DocumentNode): string {
  if (node.type === 'citation' && typeof node.attrs?.label === 'string')
    return `[${node.attrs.label}]`;
  if (node.type === 'text') {
    const href = node.marks?.find(({ type }) => type === 'link')?.attrs?.href;
    return typeof href === 'string' && href !== node.text
      ? `${node.text} (${href})`
      : (node.text ?? '');
  }
  if (node.type === 'hardBreak') return '\n';
  if (node.type === 'horizontalRule') return '---';
  const parts = node.content?.map(documentText) ?? [];
  if (node.type === 'bulletList')
    return parts.map((part) => `- ${part}`).join('\n');
  if (node.type === 'orderedList')
    return parts
      .map(
        (part, index) => `${Number(node.attrs?.start ?? 1) + index}. ${part}`
      )
      .join('\n');
  return parts.join(
    node.type === 'paragraph' || node.type === 'heading' ? '' : '\n'
  );
}
