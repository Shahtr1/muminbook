import { Text } from '@chakra-ui/react';
import { memo, useMemo } from 'react';
import type { AyahContent } from '../../types';
import type { ReadingFlowItem } from '../reader/readingFlowLayout';
import {
  VirtualReadingFlow,
  type ReadingFlowViewport,
} from '../reader/VirtualReadingFlow';

const paragraphTags = new Set(['DIV', 'H1', 'H2', 'H3', 'H4', 'LI', 'P', 'BR']);
const ignoredTags = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT']);

// Template contents stay inert. Render only text, never the upstream elements or attributes.
export function tafsirParagraphs(html: string) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const paragraphs: string[] = [];
  let paragraph = '';
  const flush = () => {
    if (paragraph.trim()) paragraphs.push(paragraph.trim());
    paragraph = '';
  };
  const visit = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      paragraph += node.textContent ?? '';
      return;
    }
    if (ignoredTags.has(node.nodeName)) return;
    const boundary = paragraphTags.has(node.nodeName);
    if (boundary) flush();
    node.childNodes.forEach(visit);
    if (boundary) flush();
  };
  visit(template.content);
  flush();
  return paragraphs;
}

export const TafsirContent = memo(function TafsirContent({
  data,
  textScale,
  ...viewport
}: { data: AyahContent[]; textScale: number } & ReadingFlowViewport) {
  const items = useMemo(
    () =>
      data.flatMap<ReadingFlowItem>(({ uuid, content, passage }) => {
        const coverage = content.tafsir;
        if (!coverage) return [];
        const label =
          coverage.from === coverage.to
            ? coverage.from
            : `${coverage.from}–${coverage.to}`;
        const id =
          coverage.passageId === undefined
            ? `tafsir-gap-${uuid}`
            : `tafsir-${coverage.passageId}`;
        const paragraphs = tafsirParagraphs(content.text);
        return [
          {
            id,
            kind: 'block',
            passage,
            content: (
              <Text as="h2" fontWeight="semibold">
                {paragraphs.length
                  ? `Tafsir · ${label}`
                  : `No commentary available · ${label}`}
              </Text>
            ),
          },
          ...paragraphs.map((text, index): ReadingFlowItem => ({
            id: `${id}-${index}`,
            kind: 'text',
            text,
            passage,
            selectable: true,
          })),
        ];
      }),
    [data]
  );
  const scale = textScale / 100;
  return (
    <VirtualReadingFlow
      {...viewport}
      items={items}
      mode="paragraphs"
      lang="en"
      dir="ltr"
      fontSize={`${20 * scale}px`}
      lineHeight={Math.ceil(34 * scale)}
      blockHeight={Math.ceil(42 * scale)}
      paragraphGap={Math.ceil(8 * scale)}
      css={{ paddingInline: '4' }}
    />
  );
});
