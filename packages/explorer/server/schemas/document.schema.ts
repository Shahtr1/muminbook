import { productLimits } from '@muminbook/core';
import {
  countDocumentLines,
  maxDocumentLines,
  documentFontFamilies,
  documentFontSizes,
  documentTextColors,
  documentSourceLink,
  quranReferenceSource,
  QURAN_DIVISION_COUNTS,
  QuranDivisionType,
  type DocumentNode,
} from '@muminbook/core';
import { z } from 'zod';
import { bookPassageAddressSchema } from '@muminbook/server/schemas/book-passage.schema';

const documentCitationAddressSchema = z.union([
  bookPassageAddressSchema,
  z.strictObject({
    kind: z.literal(quranReferenceSource),
    surah: z
      .number()
      .int()
      .min(1)
      .max(QURAN_DIVISION_COUNTS[QuranDivisionType.Surah]),
    ayah: z.number().int().min(1).max(286),
  }),
  z.strictObject({
    kind: z.literal('document'),
    fileId: z.string().regex(/^[a-f0-9]{24}$/),
    location: z
      .strictObject({
        blockId: z.uuid(),
        offset: z.number().int().min(0).max(80_000),
        before: z.string().max(24),
        after: z.string().max(48),
      })
      .optional(),
  }),
]);

const inline = ['text', 'hardBreak', 'citation'];
const blocks = [
  'paragraph',
  'heading',
  'blockquote',
  'quotation',
  'bulletList',
  'orderedList',
  'horizontalRule',
];
const dir = z.enum(['ltr', 'rtl', 'auto']).nullish();
const direction = z.strictObject({ dir });
const blockAttributes = {
  id: z.uuid(),
  dir,
  textAlign: z.enum(['left', 'center', 'right', 'justify']).nullish(),
};
const marks = z
  .array(
    z.discriminatedUnion('type', [
      z.strictObject({
        type: z.enum(['bold', 'italic', 'underline', 'strike', 'highlight']),
      }),
      z.strictObject({
        type: z.literal('textStyle'),
        attrs: z.strictObject({
          fontFamily: z.enum(documentFontFamilies).nullish(),
          color: z
            .string()
            .refine((value) =>
              documentTextColors.some((allowed) => allowed.value === value)
            )
            .nullish(),
          fontSize: z
            .number()
            .refine((size) =>
              documentFontSizes.some((allowed) => size === allowed)
            )
            .nullish(),
        }),
      }),
      z.strictObject({
        type: z.literal(documentSourceLink),
        attrs: z.strictObject({
          address: documentCitationAddressSchema,
          label: z.string().min(1).max(300),
        }),
      }),
      z.strictObject({
        type: z.literal('link'),
        attrs: z.strictObject({
          href: z
            .string()
            .max(2048)
            .refine((link) => {
              const url = URL.parse(link);
              return url?.protocol === 'https:' || url?.protocol === 'http:';
            }),
          target: z.literal('_blank').optional(),
          rel: z.literal('noopener noreferrer nofollow').optional(),
          class: z.null().optional(),
          title: z.string().max(256).nullish(),
        }),
      }),
    ])
  )
  .max(7)
  .optional();
const children = z.array(z.unknown()).max(1000);
const nodes = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('doc'),
    attrs: direction.optional(),
    content: children.min(1),
  }),
  z.strictObject({
    type: z.literal('paragraph'),
    attrs: z.strictObject(blockAttributes),
    content: children.optional(),
  }),
  z.strictObject({
    type: z.literal('heading'),
    attrs: z.strictObject({
      ...blockAttributes,
      level: z.number().int().min(1).max(3),
    }),
    content: children.optional(),
  }),
  z.strictObject({
    type: z.enum(['blockquote', 'bulletList', 'listItem']),
    attrs: direction.optional(),
    content: children.min(1),
  }),
  z.strictObject({
    type: z.literal('quotation'),
    attrs: z.strictObject({
      dir,
      original: z.string().min(1).max(80_000),
      address: bookPassageAddressSchema,
      label: z.string().min(1).max(300),
      replacement: z
        .strictObject({
          address: bookPassageAddressSchema,
          label: z.string().min(1).max(300),
        })
        .nullish(),
    }),
    content: children.length(1),
  }),
  z.strictObject({
    type: z.literal('orderedList'),
    attrs: z
      .strictObject({
        dir,
        start: z.number().int().min(0).max(1000000),
        type: z.enum(['1', 'a', 'A', 'i', 'I']).nullish(),
      })
      .optional(),
    content: children.min(1),
  }),
  z.strictObject({
    type: z.literal('text'),
    text: z.string().min(1).max(80_000),
    marks,
  }),
  z.strictObject({
    type: z.literal('citation'),
    attrs: z.strictObject({
      address: documentCitationAddressSchema,
      label: z.string().min(1).max(300),
      dir,
    }),
    marks,
  }),
  z.strictObject({
    type: z.literal('hardBreak'),
    attrs: direction.optional(),
    marks,
  }),
  z.strictObject({
    type: z.literal('horizontalRule'),
    attrs: direction.optional(),
  }),
]);

function validDocument(content: unknown) {
  const ids = new Set<string>();
  const pending = [{ value: content, depth: 0, allowed: ['doc'] }];
  let count = 0;
  while (pending.length) {
    const { value, depth, allowed } = pending.pop()!;
    if (++count > 4000 || depth > 16) return false;
    const parsed = nodes.safeParse(value);
    if (!parsed.success || !allowed.includes(parsed.data.type)) return false;
    const node = parsed.data;
    if (node.type === 'paragraph' || node.type === 'heading') {
      if (ids.has(node.attrs.id)) return false;
      ids.add(node.attrs.id);
    }
    if (!('content' in node)) continue;
    node.content?.forEach((child, index) => {
      const allowedChildren =
        node.type === 'quotation'
          ? ['paragraph']
          : node.type === 'bulletList' || node.type === 'orderedList'
            ? ['listItem']
            : node.type === 'paragraph' || node.type === 'heading'
              ? inline
              : node.type === 'listItem' && index === 0
                ? ['paragraph']
                : blocks;
      pending.push({
        value: child,
        depth: depth + 1,
        allowed: allowedChildren,
      });
    });
  }
  return (
    Buffer.byteLength(JSON.stringify(content)) <= productLimits.maxDocumentBytes
  );
}

export const documentSaveSchema = z.strictObject({
  revision: z
    .number()
    .int()
    .min(0)
    .max(Number.MAX_SAFE_INTEGER - 1),
  schemaVersion: z.literal(1),
  content: z
    .custom<DocumentNode>(validDocument, 'Invalid or oversized document')
    .refine((content) => countDocumentLines(content) <= maxDocumentLines, {
      error: () => `A document can contain up to ${maxDocumentLines} lines.`,
    }),
});
