import {
  documentSourceLink,
  type BookPassageAddress,
  type DocumentCitation,
} from '@muminbook/core';
import { Mark, Node } from '@tiptap/react';

export function citationFromControl(target: EventTarget | null) {
  const value =
    target instanceof HTMLElement &&
    target.closest<HTMLElement>('[data-document-citation]')?.dataset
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

export const DocumentSourceLink = Mark.create({
  name: documentSourceLink,
  excludes: `${documentSourceLink} link`,
  inclusive: false,
  addAttributes() {
    return {
      address: { default: null, rendered: false },
      label: { default: '', rendered: false },
    };
  },
  parseHTML() {
    return [
      {
        tag: 'span[data-document-citation]',
        getAttrs: (element) => {
          const address = citationFromControl(element);
          const label = element.title;
          return address && label ? { address, label } : false;
        },
      },
    ];
  },
  renderHTML({ mark }) {
    const { address, label } = mark.attrs as DocumentCitation;
    return [
      'span',
      {
        'data-document-citation': JSON.stringify(address),
        role: 'link',
        tabindex: '0',
        title: label,
      },
      0,
    ];
  },
});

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
