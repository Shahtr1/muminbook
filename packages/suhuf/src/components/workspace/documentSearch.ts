import type { Node } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { DecorationSet } from '@tiptap/pm/view';
import { Extension } from '@tiptap/react';

export const documentSearchKey = new PluginKey<DecorationSet>(
  'suhufDocumentSearch'
);

export const DocumentSearchHighlights = Extension.create({
  name: 'suhufDocumentSearch',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: documentSearchKey,
        state: {
          init: () => DecorationSet.empty,
          apply: (transaction, previous) =>
            transaction.getMeta(documentSearchKey) ??
            previous.map(transaction.mapping, transaction.doc),
        },
        props: { decorations: (state) => documentSearchKey.getState(state) },
      }),
    ];
  },
});

export function documentMatches(doc: Node, query: string, matchCase: boolean) {
  if (!query) return [];
  const literal = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(literal, matchCase ? 'gu' : 'giu');
  const matches: { from: number; to: number }[] = [];
  doc.descendants((node, position) => {
    if (!node.isTextblock) return true;
    const text = node.textBetween(0, node.content.size, undefined, '\n');
    for (const match of text.matchAll(pattern)) {
      const from = position + 1 + match.index;
      matches.push({ from, to: from + match[0].length });
    }
    return false;
  });
  return matches;
}
