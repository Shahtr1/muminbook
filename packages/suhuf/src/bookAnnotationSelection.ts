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

  const parts = viewport.querySelectorAll(
    '[data-reading-passage-uuid] [data-reading-text]'
  );
  const selected: string[] = [];
  let textOffset: number | undefined;
  for (const part of parts) {
    if (!range.intersectsNode(part)) continue;
    let words = '';
    let prefix = 0;
    let localStart: number | undefined;
    for (const node of annotationTextNodes(part)) {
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
    if (!selected.length && localStart !== undefined)
      textOffset = Number(base) + localStart;
    selected.push(words);
  }
  const text = selected.join(' ').trim();
  return text ? { text, textOffset } : undefined;
}
