import { hadithSections } from '@muminbook/core';

export function annotationHadithSection(part: Element) {
  const value = part
    .closest('[data-reading-hadith-section]')
    ?.getAttribute('data-reading-hadith-section');
  return hadithSections.find((section) => section === value);
}

export function annotationTextNodes(part: Element) {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.parentElement?.closest('[data-reading-ayah-marker]')
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  return nodes;
}

export function selectedBookAnnotationText(uuid: number) {
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return;
  const range = selection.getRangeAt(0);
  const start = range.startContainer;
  const end = range.endContainer;
  const viewport = (
    start instanceof Element ? start : start.parentElement
  )?.closest('[aria-label="Book text"]');
  if (!viewport?.contains(end)) return;

  const hadith = (
    start instanceof Element ? start : start.parentElement
  )?.closest('[data-reading-hadith-section]');
  if (hadith && !hadith.contains(end)) return;
  const section = hadith ? annotationHadithSection(hadith) : undefined;

  const parts = (hadith ?? viewport).querySelectorAll(
    '[data-reading-passage-uuid] [data-reading-text]'
  );
  const selected: string[] = [];
  let textOffset: number | undefined;
  let precedingText = '';
  for (const part of parts) {
    if (!range.intersectsNode(part)) {
      if (hadith && !selected.length)
        precedingText +=
          annotationTextNodes(part)
            .map((node) => node.data)
            .join('') + ' ';
      continue;
    }
    let words = '';
    let prefix = 0;
    let localStart: number | undefined;
    const nodes = annotationTextNodes(part);
    for (const node of nodes) {
      if (range.intersectsNode(node)) {
        const from = node === start ? range.startOffset : 0;
        const to = node === end ? range.endOffset : node.length;
        const chunk = node.data.slice(from, to);
        if (localStart === undefined && chunk.trim())
          localStart = prefix + from + chunk.length - chunk.trimStart().length;
        words += chunk;
      }
      prefix += node.length;
    }
    if (!words.trim()) continue;
    const anchor = part.closest<HTMLElement>('[data-reading-passage-uuid]');
    if (anchor?.dataset.readingPassageUuid !== String(uuid)) return;
    const base = anchor.dataset.readingTextOffset;
    if (base === undefined) return;
    if (!selected.length && localStart !== undefined) {
      const localText = nodes.map((node) => node.data).join('');
      textOffset = hadith
        ? (precedingText + localText.slice(0, localStart))
            .replace(/[ \t\r\n\f]+/gu, ' ')
            .trimStart().length
        : Number(base) + localStart;
    }
    selected.push(words);
  }
  const text = selected.join(' ').trim();
  return text ? { text, textOffset, ...(section && { section }) } : undefined;
}
