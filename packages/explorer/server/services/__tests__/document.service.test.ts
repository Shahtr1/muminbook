import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';
import { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configureProductLimits } from '@muminbook/core';
import ResourceModel from '../../models/resource.model.js';
import { documentSaveSchema } from '../../schemas/document.schema.js';
import { getDocument, saveDocument } from '../document.service.js';

const id = new Types.ObjectId();
const owner = new Types.ObjectId();
const blockId = '3e497128-bfb2-46fb-915e-12efcb564ab1';
const paragraph = {
  type: 'paragraph',
  attrs: { id: blockId },
  content: [{ type: 'text', text: 'Private reflection' }],
};
const draft = {
  schemaVersion: 1 as const,
  revision: 4,
  content: { type: 'doc', content: [paragraph] },
};

afterEach(() => vi.restoreAllMocks());

function existingDocument(documentContent: unknown) {
  return vi.spyOn(ResourceModel, 'findOne').mockReturnValue({
    lean: async () => (documentContent ? { documentContent } : null),
  } as never);
}

describe('native document saves', () => {
  it('accepts the current revision atomically for an owned, active document', async () => {
    const update = vi
      .spyOn(ResourceModel, 'updateOne')
      .mockResolvedValue({ matchedCount: 1 } as never);
    const saved = { ...draft, revision: 5 };
    await expect(saveDocument(id, owner, draft)).resolves.toEqual(saved);
    expect(update).toHaveBeenCalledExactlyOnceWith(
      {
        _id: { $eq: id },
        userId: { $eq: owner },
        type: 'file',
        fileFormat: 'document',
        deleted: false,
        'documentContent.revision': { $eq: 4 },
      },
      { $set: { documentContent: saved } }
    );
  });

  it('rejects a simultaneous edit with a conflicting document at the next revision', async () => {
    vi.spyOn(ResourceModel, 'updateOne').mockResolvedValue({
      matchedCount: 0,
    } as never);
    existingDocument({
      ...draft,
      revision: 5,
      content: { type: 'doc', content: [{ ...paragraph, content: [] }] },
    });
    await expect(saveDocument(id, owner, draft)).rejects.toMatchObject({
      statusCode: CONFLICT,
    });
  });

  it('accepts a retry when the previous write was saved and its response was lost', async () => {
    vi.spyOn(ResourceModel, 'updateOne').mockResolvedValue({
      matchedCount: 0,
    } as never);
    const saved = { ...draft, revision: 5 };
    existingDocument(saved);
    await expect(saveDocument(id, owner, draft)).resolves.toEqual(saved);
  });

  it('keeps unavailable documents outside both the read and stale-save scope', async () => {
    const find = existingDocument(null);
    vi.spyOn(ResourceModel, 'updateOne').mockResolvedValue({
      matchedCount: 0,
    } as never);
    await expect(getDocument(id, owner)).rejects.toMatchObject({
      statusCode: NOT_FOUND,
    });
    await expect(saveDocument(id, owner, draft)).rejects.toMatchObject({
      statusCode: NOT_FOUND,
    });
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({ userId: { $eq: owner }, deleted: false }),
      { documentContent: 1 }
    );
  });
});

describe('native document validation', () => {
  it('applies changed line and byte limits without rebuilding the schema', () => {
    const twoLines = {
      ...draft,
      content: {
        type: 'doc',
        content: [
          paragraph,
          {
            ...paragraph,
            attrs: { id: '00000000-0000-4000-8000-000000000001' },
          },
        ],
      },
    };
    try {
      configureProductLimits({ maxDocumentLines: 1 });
      expect(documentSaveSchema.safeParse(twoLines).success).toBe(false);
      configureProductLimits({ maxDocumentLines: 2 });
      expect(documentSaveSchema.safeParse(twoLines).success).toBe(true);
      configureProductLimits({ maxDocumentBytes: 1024 });
      const content = {
        type: 'doc',
        content: [
          { ...paragraph, content: [{ type: 'text', text: 'x'.repeat(1100) }] },
        ],
      };
      expect(documentSaveSchema.safeParse({ ...draft, content }).success).toBe(
        false
      );
    } finally {
      configureProductLimits();
    }
  });
  it('limits documents to 300 explicit lines and accepts validated font styles', () => {
    const makeDoc = (count: number) => ({
      ...draft,
      content: {
        type: 'doc',
        content: Array.from({ length: count }, (_, index) => ({
          type: 'paragraph',
          attrs: {
            id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
          },
          content: [
            {
              type: 'text',
              text: 'Note',
              marks: [
                {
                  type: 'textStyle',
                  attrs: { fontFamily: 'Georgia', fontSize: 20 },
                },
              ],
            },
          ],
        })),
      },
    });
    expect(documentSaveSchema.safeParse(makeDoc(300)).success).toBe(true);
    expect(documentSaveSchema.safeParse(makeDoc(301)).success).toBe(false);
    const invalid = makeDoc(1);
    invalid.content.content[0].content[0].marks[0].attrs.fontFamily =
      'url(https://example.test/)';
    expect(documentSaveSchema.safeParse(invalid).success).toBe(false);
  });
  it('accepts a highlighted, aligned paragraph and a divider', () => {
    const content = {
      type: 'doc',
      content: [
        {
          ...paragraph,
          attrs: { ...paragraph.attrs, textAlign: 'center' },
          content: [
            {
              type: 'text',
              text: 'Study notes',
              marks: [{ type: 'highlight' }],
            },
          ],
        },
        { type: 'horizontalRule', attrs: { dir: 'auto' } },
      ],
    };
    expect(documentSaveSchema.safeParse({ ...draft, content }).success).toBe(
      true
    );
  });

  it('accepts supported rich-text content and rejects duplicate block identities', () => {
    expect(documentSaveSchema.safeParse(draft).success).toBe(true);
    expect(
      documentSaveSchema.safeParse({
        ...draft,
        content: { type: 'doc', content: [paragraph, paragraph] },
      }).success
    ).toBe(false);
  });

  it('rejects unsupported content and documents over the byte limit', () => {
    expect(
      documentSaveSchema.safeParse({
        ...draft,
        content: { type: 'doc', content: [{ type: 'image' }] },
      }).success
    ).toBe(false);
    const content = [{ type: 'text', text: 'م'.repeat(33_000) }];
    expect(
      documentSaveSchema.safeParse({
        ...draft,
        content: { type: 'doc', content: [{ ...paragraph, content }] },
      }).success
    ).toBe(false);
  });
});
