import {
  documentSourceLink,
  type BookPassageAddress,
  type DocumentCitationAddress,
  type DocumentCitation,
  type DocumentAddress,
  quranReferenceSource,
} from '@muminbook/core';
import { Tooltip } from '@muminbook/web/ui/tooltip';
import { createContext, useContext } from 'react';
import {
  Mark,
  MarkViewContent,
  Node,
  ReactMarkViewRenderer,
  type MarkViewProps,
} from '@tiptap/react';

export function citationFromControl(target: EventTarget | null) {
  const value =
    target instanceof HTMLElement &&
    target.closest<HTMLElement>('[data-document-citation]')?.dataset
      .documentCitation;
  if (!value) return;
  try {
    const address = JSON.parse(value) as
      | (Partial<BookPassageAddress> & {
          surah?: number;
          ayah?: number;
          fileId?: string;
          location?: DocumentAddress['location'];
        })
      | null;
    if (
      address?.kind === 'document' &&
      typeof address.fileId === 'string' &&
      /^[a-f0-9]{24}$/.test(address.fileId)
    ) {
      const location = address.location;
      if (
        location !== undefined &&
        (!location ||
          typeof location.blockId !== 'string' ||
          !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
            location.blockId
          ) ||
          !Number.isInteger(location.offset) ||
          location.offset < 0 ||
          location.offset > 80_000 ||
          typeof location.before !== 'string' ||
          location.before.length > 24 ||
          typeof location.after !== 'string' ||
          location.after.length > 48)
      )
        return;
      return {
        kind: 'document',
        fileId: address.fileId,
        ...(location ? { location } : {}),
      } satisfies DocumentAddress;
    }
    if (
      address?.kind === quranReferenceSource &&
      typeof address.surah === 'number' &&
      typeof address.ayah === 'number' &&
      Number.isInteger(address.surah) &&
      Number.isInteger(address.ayah) &&
      address.surah >= 1 &&
      address.surah <= 114 &&
      address.ayah >= 1 &&
      address.ayah <= 286
    )
      return {
        kind: quranReferenceSource,
        surah: address.surah,
        ayah: address.ayah,
      } satisfies DocumentCitationAddress;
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

export function citationControlRect(target: EventTarget | null) {
  return target instanceof HTMLElement
    ? target
        .closest<HTMLElement>('[data-document-citation]')
        ?.getBoundingClientRect()
    : undefined;
}

export const DocumentSourceLinkContext = createContext<
  ((address: DocumentCitationAddress, trigger: HTMLElement) => void) | undefined
>(undefined);

function DocumentSourceLinkView({ mark }: MarkViewProps) {
  const { address, label } = mark.attrs as DocumentCitation;
  const open = useContext(DocumentSourceLinkContext);
  return (
    <Tooltip content={label}>
      <span
        data-document-citation={JSON.stringify(address)}
        role="link"
        tabIndex={0}
        onClick={(event) => {
          event.stopPropagation();
          const target = citationFromControl(event.currentTarget);
          if (target) open?.(target, event.currentTarget);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          event.stopPropagation();
          const target = citationFromControl(event.currentTarget);
          if (target) open?.(target, event.currentTarget);
        }}
      >
        <MarkViewContent />
      </span>
    </Tooltip>
  );
}

export const DocumentSourceLink = Mark.create({
  name: documentSourceLink,
  excludes: `${documentSourceLink} link`,
  inclusive: false,
  addMarkView() {
    return ReactMarkViewRenderer(DocumentSourceLinkView);
  },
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
