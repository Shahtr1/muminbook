import { parseFragment, type DefaultTreeAdapterTypes } from 'parse5';

const paragraphTags = new Set(['div', 'h1', 'h2', 'h3', 'h4', 'li', 'p', 'br']);
const headingTags = new Set(['h1', 'h2', 'h3', 'h4']);
const ignoredTags = new Set(['script', 'style', 'template', 'noscript']);

type TafsirBlock = { text: string; presentation?: 'heading' | 'arabic' };

export function tafsirBlocks(html: string): TafsirBlock[] {
  const blocks: TafsirBlock[] = [];
  let paragraph = '';
  let heading = false;
  const flush = () => {
    const text = paragraph.trim();
    if (text)
      blocks.push({
        text,
        presentation: heading
          ? 'heading'
          : /\p{Script=Arabic}/u.test(text) && !/\p{Script=Latin}/u.test(text)
            ? 'arabic'
            : undefined,
      });
    paragraph = '';
  };
  const visit = (node: DefaultTreeAdapterTypes.ChildNode) => {
    if ('value' in node) {
      paragraph += node.value;
      return;
    }
    if (!('tagName' in node) || ignoredTags.has(node.tagName)) return;
    const boundary = paragraphTags.has(node.tagName);
    if (boundary) flush();
    const previousHeading = heading;
    if (headingTags.has(node.tagName)) heading = true;
    node.childNodes.forEach(visit);
    if (boundary) flush();
    heading = previousHeading;
  };
  parseFragment(html, { scriptingEnabled: false }).childNodes.forEach(visit);
  flush();
  return blocks;
}

export function bookAnnotationText(text: string, kind: string) {
  return kind === 'commentary'
    ? tafsirBlocks(text)
        .map((block) => block.text)
        .join('\n\n')
    : text;
}

export function matchBookAnnotationText(
  source: string,
  selection: string,
  textOffset?: number
) {
  const words = [...source.matchAll(/[^ \t\r\n\f]+/gu)];
  const text = words.map(([word]) => word).join(' ');
  const selected = selection.replace(/[ \t\r\n\f]+/gu, ' ').trim();
  const start = !selected
    ? -1
    : textOffset === undefined
      ? text.indexOf(selected)
      : textOffset >= 0 && text.startsWith(selected, textOffset)
        ? textOffset
        : -1;
  if (start < 0) return { status: 'missing' } as const;
  if (textOffset === undefined && text.indexOf(selected, start + 1) >= 0)
    return { status: 'ambiguous' } as const;

  const last = start + selected.length - 1;
  let position = 0;
  let offset = 0;
  for (const { 0: word, index } of words) {
    const end = position + word.length;
    if (start >= position && start < end) offset = index + start - position;
    if (last < end)
      return {
        status: 'matched',
        offset,
        end: index + last - position + 1,
      } as const;
    position = end + 1;
  }
  return { status: 'missing' } as const;
}
