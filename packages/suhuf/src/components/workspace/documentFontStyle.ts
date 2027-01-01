import {
  documentFontFamilies,
  documentFontSizes,
  documentTextColors,
} from '@muminbook/core';
import { Mark } from '@tiptap/react';

export function documentFontFamily(value: unknown) {
  return documentFontFamilies.find((family) => family === value) ?? null;
}

export function documentFontSize(value: unknown) {
  return documentFontSizes.find((size) => size === value) ?? null;
}

export function documentTextColor(value: unknown) {
  return documentTextColors.find((color) => color.value === value) ?? null;
}

export const DocumentFontStyle = Mark.create({
  name: 'textStyle',
  addAttributes() {
    return {
      fontFamily: {
        default: null,
        parseHTML: (element) =>
          documentFontFamily(
            element.style.fontFamily.replaceAll('"', '').replaceAll("'", '')
          ),
        renderHTML: ({ fontFamily }) => {
          const family = documentFontFamily(fontFamily);
          return family ? { style: `font-family: ${family}` } : {};
        },
      },
      fontSize: {
        default: null,
        parseHTML: (element) =>
          element.style.fontSize.endsWith('px')
            ? documentFontSize(Number.parseFloat(element.style.fontSize))
            : null,
        renderHTML: ({ fontSize }) => {
          const size = documentFontSize(fontSize);
          return size
            ? {
                style: `font-size: ${size}px; --document-mark-font-size: ${size}px`,
              }
            : {};
        },
      },
      color: {
        default: null,
        parseHTML: (element) =>
          documentTextColor(element.dataset.documentTextColor)?.value ?? null,
        renderHTML: ({ color }) => {
          const selected = documentTextColor(color);
          return selected
            ? {
                'data-document-text-color': selected.value,
                style: `color: var(--document-color-${selected.value}, ${selected.light})`,
              }
            : {};
        },
      },
    };
  },
  parseHTML() {
    return [
      {
        tag: 'span[style]',
        getAttrs: (element) =>
          element.style.fontFamily ||
          element.style.fontSize ||
          documentTextColor(element.dataset.documentTextColor)
            ? null
            : false,
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return ['span', HTMLAttributes, 0];
  },
});
