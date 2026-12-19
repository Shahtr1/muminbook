import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';
import { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
