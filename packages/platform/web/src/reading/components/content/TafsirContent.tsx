import { Text, type SystemStyleObject } from '@chakra-ui/react';
import { memo, useMemo } from 'react';
import type { AyahContent } from '../../types';
import type { ReadingFlowItem } from '../reader/readingFlowLayout';
import {
  VirtualReadingFlow,
  type ReadingFlowViewport,
} from '../reader/VirtualReadingFlow';

const paragraphTags = new Set(['DIV', 'H1', 'H2', 'H3', 'H4', 'LI', 'P', 'BR']);
const ignoredTags = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT']);
export type TafsirAppearance = {
  fontFamily: string;
  viewport: SystemStyleObject;
  page: SystemStyleObject;
  reference: SystemStyleObject;
};
type TafsirBlock = { text: string; presentation?: 'heading' | 'arabic' };

// Template contents stay inert. Render only text, never the upstream elements or attributes.
export function tafsirBlocks(html: string) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const paragraphs: TafsirBlock[] = [];
  let paragraph = '';
  let heading = false;
  const flush = () => {
    const text = paragraph.trim();
    if (text)
      paragraphs.push({
        text,
        presentation: heading
          ? 'heading'
          : /\p{Script=Arabic}/u.test(text) && !/\p{Script=Latin}/u.test(text)
            ? 'arabic'
            : undefined,
      });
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
    const previousHeading = heading;
    if (['H1', 'H2', 'H3', 'H4'].includes(node.nodeName)) heading = true;
    node.childNodes.forEach(visit);
    if (boundary) flush();
    heading = previousHeading;
  };
  visit(template.content);
  flush();
  return paragraphs;
}

export function tafsirParagraphs(html: string) {
  return tafsirBlocks(html).map(({ text }) => text);
}

export const TafsirContent = memo(function TafsirContent({
  data,
  textScale,
  appearance,
  ...viewport
}: {
  data: AyahContent[];
  textScale: number;
  appearance?: TafsirAppearance;
} & ReadingFlowViewport) {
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
        const paragraphs = tafsirBlocks(content.text);
        return [
          {
            id,
            kind: 'block',
            passage,
            content: (
              <Text as="h2" css={appearance?.reference}>
                {paragraphs.length
                  ? `Tafsir · ${label}`
                  : `No commentary available · ${label}`}
              </Text>
            ),
          },
          ...paragraphs.map(
            ({ text, presentation }, index): ReadingFlowItem => ({
              id: `${id}-${index}`,
              kind: 'text',
              text,
              passage,
              selectable: true,
              presentation,
              fontScale: presentation === 'arabic' ? 1.6 : undefined,
              centered: presentation !== undefined,
            })
          ),
        ];
      }),
    [data, appearance]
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
      fontFamily={appearance?.fontFamily}
      lineHeight={Math.ceil(48 * scale)}
      blockHeight={Math.ceil(64 * scale)}
      paragraphGap={Math.ceil(14 * scale)}
      endPadding={40}
      css={appearance?.page ?? { paddingInline: '4' }}
    />
  );
});
