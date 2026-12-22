import {
  documentCitationKey,
  documentSourceLink,
  type DocumentCitation,
  type DocumentCitationAddress,
} from '@muminbook/core';
import { getMarkRange, type Editor } from '@tiptap/core';

export function referenceRepairTarget(
  editor: Editor,
  address: DocumentCitationAddress,
  target?: EventTarget | null,
  quotationPosition?: number
) {
  const doc = editor.state.doc;
  const control =
    target instanceof HTMLElement
      ? target.closest<HTMLElement>('[data-document-citation]')
      : undefined;
  const position =
    quotationPosition ??
    (control?.parentNode
      ? editor.view.posAtDOM(
          control.parentNode,
          Array.from(control.parentNode.childNodes).indexOf(control)
        )
      : undefined);
  if (position === undefined || position < 0 || position >= doc.content.size)
    return;
  const node = doc.nodeAt(position);
  const isQuotation = node?.type.name === 'quotation';
  if (isQuotation || node?.type.name === 'citation') {
    const text = isQuotation
      ? String(node.attrs.original)
      : String(node.attrs.label);
    return {
      doc,
      text,
      quotation: isQuotation,
      apply(citation: DocumentCitation) {
        if (isQuotation && !('edition' in citation.address)) return false;
        return editor.commands.command(({ tr, dispatch }) => {
          if (tr.doc !== doc) return false;
          if (dispatch)
            tr.setNodeMarkup(position, undefined, {
              ...node.attrs,
              ...(isQuotation ? { replacement: citation } : citation),
            });
          return true;
        });
      },
    };
  }
  const markType = editor.schema.marks[documentSourceLink];
  const mark = node?.marks.find(
    (candidate) =>
      candidate.type === markType &&
      documentCitationKey(candidate.attrs.address) ===
        documentCitationKey(address)
  );
  if (!mark) return;
  const range = getMarkRange(doc.resolve(position), markType, mark.attrs);
  if (!range) return;
  return {
    doc,
    text: doc.textBetween(range.from, range.to, ' '),
    quotation: false,
    apply(citation: DocumentCitation) {
      return editor.commands.command(({ tr, dispatch }) => {
        if (tr.doc !== doc) return false;
        if (dispatch)
          tr.addMark(range.from, range.to, markType.create({ ...citation }));
        return true;
      });
    },
  };
}
