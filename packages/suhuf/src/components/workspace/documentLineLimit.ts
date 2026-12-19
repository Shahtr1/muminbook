import {
  countDocumentLines,
  maxDocumentLines,
  type DocumentNode,
} from '@muminbook/core';
import { Plugin } from '@tiptap/pm/state';
import { Extension } from '@tiptap/react';

export const DocumentLineLimit = Extension.create<{ onLimit: () => void }>({
  name: 'documentLineLimit',
  addOptions() {
    return { onLimit: () => undefined };
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        filterTransaction: (transaction, state) => {
          if (!transaction.docChanged) return true;
          const lines = countDocumentLines(
            transaction.doc.toJSON() as DocumentNode
          );
          if (lines <= maxDocumentLines) return true;
          // Previously saved documents can be opened and shortened safely.
          if (lines <= countDocumentLines(state.doc.toJSON() as DocumentNode))
            return true;
          this.options.onLimit();
          return false;
        },
      }),
    ];
  },
});
