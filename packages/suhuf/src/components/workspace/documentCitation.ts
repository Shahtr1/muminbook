import type { BookPassageAddress, DocumentCitation } from '@muminbook/core';
import { Node } from '@tiptap/react';

export function citationFromControl(target: EventTarget | null) {
  const value =
    target instanceof HTMLElement &&
    target.closest<HTMLElement>('button[data-document-citation]')?.dataset
      .documentCitation;
  if (!value) return;
  try {
    const address = JSON.parse(value) as Partial<BookPassageAddress> | null;
    if (
      typeof address?.source === 'string' &&
      typeof address.edition === 'string' &&
      typeof address.kind === 'string' &&
      typeof address.passage === 'string'
    )
      return address as BookPassageAddress;
  } catch {
    return;
  }
}

export const DocumentCitationNode = Node.create({
  name: 'citation',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,
  addAttributes() {
    return {
      address: { default: null, rendered: false },
      label: { default: '', rendered: false },
    };
  },
  parseHTML() {
    return [
      {
        tag: 'button[data-document-citation]',
        getAttrs: (element) => {
          const address = citationFromControl(element);
          const label = element.textContent;
          return address && label ? { address, label } : false;
        },
      },
    ];
  },
  renderHTML({ node }) {
    const { address, label } = node.attrs as DocumentCitation;
    return [
      'button',
      {
        type: 'button',
        'data-document-citation': JSON.stringify(address),
        contenteditable: 'false',
      },
      label,
    ];
  },
  renderText({ node }) {
    return String(node.attrs.label);
  },
});
