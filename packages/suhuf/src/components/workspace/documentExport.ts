import type { DocumentNode } from '@muminbook/core';
import { getNativeDocumentExport } from '@muminbook/web/files/documentExport';
import type { Editor } from '@tiptap/react';
import { documentText } from './documentText';

export function documentPrintHtml(name: string, editor: Editor) {
  const title = document.createElement('title');
  title.textContent = name;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">${title.outerHTML}
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
  <style>
    @page { margin: 18mm; }
    body { margin: 0; color: #171717; font: 11pt/1.6 system-ui, sans-serif; overflow-wrap: anywhere; }
    p { white-space: pre-wrap; margin: 0 0 .6em; orphans: 2; widows: 2; }
    h1,h2,h3 { break-after: avoid; line-height: 1.3; }
    blockquote { margin-inline: 0; border-inline-start: 2px solid #999; padding-inline-start: 1em; }
    a { color: #175f59; text-decoration: underline; }
    mark { background: #fff1a8; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  </style></head><body><main dir="auto">${editor.getHTML()}</main></body></html>`;
}

export async function downloadDocumentText(name: string, editor: Editor) {
  const content = documentText(editor.getJSON() as DocumentNode);
  const native = getNativeDocumentExport();
  if (native) return native.saveText({ name: `${name}.txt`, content });
  const url = URL.createObjectURL(
    new Blob([content], { type: 'text/plain;charset=utf-8' })
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `${name}.txt`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function printDocument(name: string, editor: Editor) {
  const html = documentPrintHtml(name, editor);
  const native = getNativeDocumentExport();
  if (native) return native.printPdf({ name, html });
  const frame = document.createElement('iframe');
  frame.title = 'Document print preview';
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals');
  frame.style.cssText =
    'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.onload = () => {
    const preview = frame.contentWindow;
    if (!preview) {
      frame.remove();
      return;
    }
    preview.addEventListener('afterprint', () => frame.remove(), {
      once: true,
    });
    preview.print();
  };
  frame.srcdoc = html;
  document.body.append(frame);
}
