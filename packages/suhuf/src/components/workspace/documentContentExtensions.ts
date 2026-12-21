import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import StarterKit from '@tiptap/starter-kit';
import { DocumentFontStyle } from './documentFontStyle';
import UniqueID from '@tiptap/extension-unique-id';
import { DocumentCitationNode, DocumentSourceLink } from './documentCitation';
import { DocumentQuotation } from './documentQuotation';

export function isDocumentWebUrl(value: string) {
  const url = URL.parse(value);
  return (
    value.length <= 2048 &&
    (url?.protocol === 'https:' || url?.protocol === 'http:')
  );
}

// Use the same supported content in editable documents and saved-version previews.
export const documentContentExtensions = [
  StarterKit.configure({
    code: false,
    codeBlock: false,
    heading: { levels: [1, 2, 3] },
    link: {
      openOnClick: false,
      autolink: false,
      linkOnPaste: false,
      isAllowedUri: isDocumentWebUrl,
    },
  }),
  Highlight,
  DocumentFontStyle,
  DocumentCitationNode,
  DocumentQuotation,
  DocumentSourceLink,
  UniqueID.configure({ types: ['paragraph', 'heading'] }),
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
];
