import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';
import { Types } from 'mongoose';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  bookPassageKey,
  configureProductLimits,
  documentSourceLink,
  documentCitationKey,
  documentCitations,
  type DocumentAddress,
} from '@muminbook/core';
import ResourceModel from '../../models/resource.model.js';
import { documentSaveSchema } from '../../schemas/document.schema.js';
import {
  findDocumentBacklinks,
  getDocument,
  getDocumentBacklinks,
  saveDocument,
} from '../document.service.js';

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
const address = {
  source: 'synthetic-edition',
  edition: 'published-1',
  kind: 'narration',
  passage: 'narration-12',
};
const citingDraft = {
  ...draft,
  content: {
    type: 'doc',
    content: [
      {
        ...paragraph,
        content: [
          ...paragraph.content,
          {
            type: 'citation',
            attrs: { address, label: 'Test collection · 12', dir: 'auto' },
          },
        ],
      },
    ],
  },
};

afterEach(() => vi.restoreAllMocks());

describe('saved quotations', () => {
  const quotation = {
    type: 'quotation',
    attrs: {
      dir: 'auto',
      original: 'The original words',
      address,
      label: 'Test collection · 12',
    },
    content: [
      {
        type: 'paragraph',
        attrs: { id: blockId },
        content: [{ type: 'text', text: 'Edited words' }],
      },
    ],
  };

  it('keeps original wording and indexes the citation when current wording changes', () => {
    const saved = documentSaveSchema.parse({
      ...draft,
      content: { type: 'doc', content: [quotation] },
    });
    expect(saved.content.content?.[0].attrs?.original).toBe(
      'The original words'
    );
    expect(documentCitations(saved.content)).toEqual([
      {
        citation: {
          dir: 'auto',
          original: 'The original words',
          address,
          label: 'Test collection · 12',
        },
        blockId,
        text: 'Edited words',
      },
    ]);
  });

  it('rejects missing provenance, extra content and duplicated block identities', () => {
    for (const invalid of [
      { ...quotation, attrs: { ...quotation.attrs, original: '' } },
      { ...quotation, attrs: { ...quotation.attrs, address: null } },
      { ...quotation, content: [...quotation.content, paragraph] },
    ])
      expect(
        documentSaveSchema.safeParse({
          ...draft,
          content: { type: 'doc', content: [invalid] },
        }).success
      ).toBe(false);
    expect(
      documentSaveSchema.safeParse({
        ...draft,
        content: { type: 'doc', content: [quotation, paragraph] },
      }).success
    ).toBe(false);
  });

  it('validates and indexes a replacement reference separately from the original quotation', () => {
    const replacement = {
      address: { ...address, edition: 'current-edition' },
      label: 'Current source',
    };
    const saved = documentSaveSchema.parse({
      ...draft,
      content: {
        type: 'doc',
        content: [{ ...quotation, attrs: { ...quotation.attrs, replacement } }],
      },
    });
    expect(saved.content.content?.[0].attrs).toMatchObject({
      original: 'The original words',
      address,
      replacement,
    });
    expect(
      documentCitations(saved.content).map(({ citation }) => citation.address)
    ).toEqual([address, replacement.address]);
    expect(
      documentSaveSchema.safeParse({
        ...draft,
        content: {
          type: 'doc',
          content: [
            {
              ...quotation,
              attrs: {
                ...quotation.attrs,
                replacement: { ...replacement, address: null },
              },
            },
          ],
        },
      }).success
    ).toBe(false);
  });

  it('rechecks the replacement without requiring a previously saved original edition to remain available', async () => {
    const current = documentSaveSchema.parse({
      ...draft,
      content: { type: 'doc', content: [quotation] },
    });
    const replacement = {
      address: { ...address, edition: 'new-edition' },
      label: 'New edition',
    };
    const repaired = documentSaveSchema.parse({
      ...current,
      content: {
        type: 'doc',
        content: [{ ...quotation, attrs: { ...quotation.attrs, replacement } }],
      },
    });
    existingDocument(current);
    const update = vi
      .spyOn(ResourceModel, 'updateOne')
      .mockResolvedValue({ matchedCount: 1 } as never);
    const verify = vi.fn().mockResolvedValue(false);
    await expect(
      saveDocument(id, owner, repaired, verify)
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(update).not.toHaveBeenCalled();
    verify.mockResolvedValue(true);
    await saveDocument(id, owner, repaired, verify);
    expect(verify.mock.calls).toEqual([
      [replacement.address],
      [replacement.address],
    ]);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        'documentContent.revision': { $eq: current.revision },
      }),
      {
        $set: {
          documentContent: { ...repaired, revision: repaired.revision + 1 },
          citationTargets: [
            {
              key: documentCitationKey(address),
              blockId,
              excerpt: expect.any(String),
            },
            {
              key: documentCitationKey(replacement.address),
              blockId,
              excerpt: expect.any(String),
            },
          ],
        },
      }
    );
  });
});

function existingDocument(documentContent: unknown) {
  return vi.spyOn(ResourceModel, 'findOne').mockReturnValue({
    lean: async () => (documentContent ? { documentContent } : null),
  } as never);
}

describe('native document saves', () => {
  function documentLink(address: DocumentAddress) {
    return documentSaveSchema.parse({
      ...draft,
      content: {
        type: 'doc',
        content: [
          {
            ...paragraph,
            content: [
              {
                type: 'text',
                text: 'Private reflection',
                marks: [
                  {
                    type: documentSourceLink,
                    attrs: { address, label: 'Study notes' },
                  },
                ],
              },
            ],
          },
        ],
      },
    });
  }

  it('saves a private Document link and its backlink in one revision-checked write', async () => {
    const destination = new Types.ObjectId();
    const lookup = existingDocument(draft);
    const update = vi
      .spyOn(ResourceModel, 'updateOne')
      .mockResolvedValue({ matchedCount: 1 } as never);
    const address: DocumentAddress = {
      kind: 'document',
      fileId: String(destination),
      location: { blockId, offset: 8, before: 'Private ', after: 'reflection' },
    };
    const linked = documentLink(address);
    await saveDocument(id, owner, linked);
    expect(lookup).toHaveBeenCalledWith(
      expect.objectContaining({
        _id: { $eq: destination },
        userId: { $eq: owner },
        deleted: false,
        fileFormat: 'document',
      }),
      expect.anything()
    );
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ 'documentContent.revision': { $eq: 4 } }),
      {
        $set: {
          documentContent: { ...linked, revision: 5 },
          citationTargets: [
            {
              key: documentCitationKey(address),
              blockId,
              excerpt: expect.any(String),
            },
          ],
        },
      }
    );
  });

  it('rejects unavailable Document targets before saving any backlink', async () => {
    const lookup = existingDocument(draft);
    lookup
      .mockReturnValueOnce({
        lean: async () => ({ documentContent: draft }),
      } as never)
      .mockReturnValueOnce({ lean: async () => null } as never);
    const update = vi.spyOn(ResourceModel, 'updateOne');
    await expect(
      saveDocument(
        id,
        owner,
        documentLink({ kind: 'document', fileId: String(new Types.ObjectId()) })
      )
    ).rejects.toMatchObject({ statusCode: NOT_FOUND });
    expect(update).not.toHaveBeenCalled();
  });

  it('rejects changed locations even when an existing link points to the same block', async () => {
    const fileId = String(new Types.ObjectId());
    const original: DocumentAddress = {
      kind: 'document',
      fileId,
      location: { blockId, offset: 0, before: '', after: 'Private reflection' },
    };
    const changed: DocumentAddress = {
      ...original,
      location: {
        blockId,
        offset: 8,
        before: 'Private ',
        after: 'removed text',
      },
    };
    const current = documentLink(original);
    existingDocument(current);
    const update = vi.spyOn(ResourceModel, 'updateOne');
    await expect(
      saveDocument(id, owner, documentLink(changed))
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(update).not.toHaveBeenCalled();
  });

  it('allows unchanged links to remain while an unavailable destination awaits repair', async () => {
    const linked = documentLink({
      kind: 'document',
      fileId: String(new Types.ObjectId()),
    });
    const lookup = existingDocument(linked);
    vi.spyOn(ResourceModel, 'updateOne').mockResolvedValue({
      matchedCount: 1,
    } as never);
    await saveDocument(id, owner, linked);
    expect(lookup).toHaveBeenCalledTimes(1);
  });

  it('checks destination access before looking for incoming links', async () => {
    existingDocument(null);
    const find = vi.spyOn(ResourceModel, 'find');
    await expect(getDocumentBacklinks(id, owner)).rejects.toMatchObject({
      statusCode: NOT_FOUND,
    });
    expect(find).not.toHaveBeenCalled();
  });

  it('looks up incoming whole-Document and block links with owned, active sources', async () => {
    existingDocument(draft);
    const find = vi.spyOn(ResourceModel, 'find').mockReturnValue({
      sort: () => ({ limit: () => ({ lean: async () => [] }) }),
    } as never);
    await expect(getDocumentBacklinks(id, owner)).resolves.toEqual([]);
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: { $eq: owner },
        deleted: false,
        'citationTargets.key': {
          $in: [
            JSON.stringify(['document', String(id), null]),
            JSON.stringify(['document', String(id), blockId]),
          ],
        },
      }),
      expect.anything()
    );
  });

  it('indexes an edition-independent Quran reference in the same document revision', async () => {
    existingDocument(draft);
    const update = vi
      .spyOn(ResourceModel, 'updateOne')
      .mockResolvedValue({ matchedCount: 1 } as never);
    const reference = { kind: 'quran-reference' as const, surah: 2, ayah: 3 };
    const linked = documentSaveSchema.parse({
      ...draft,
      content: {
        type: 'doc',
        content: [
          {
            ...paragraph,
            content: [
              {
                type: 'text',
                text: 'Private reflection',
                marks: [
                  {
                    type: documentSourceLink,
                    attrs: { address: reference, label: 'Quran · 2:3' },
                  },
                ],
              },
            ],
          },
        ],
      },
    });
    const verify = vi.fn().mockResolvedValue(true);
    await saveDocument(id, owner, linked, verify);
    expect(verify).toHaveBeenCalledWith(reference);
    expect(update).toHaveBeenCalledWith(expect.anything(), {
      $set: {
        documentContent: { ...linked, revision: 5 },
        citationTargets: [
          {
            key: documentCitationKey(reference),
            blockId,
            excerpt: expect.any(String),
          },
        ],
      },
    });
    const find = vi.spyOn(ResourceModel, 'find').mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: async () => [],
    } as never);
    await findDocumentBacklinks(owner, address, [reference]);
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: { $eq: owner },
        deleted: false,
        'citationTargets.key': {
          $in: [bookPassageKey(address), documentCitationKey(reference)],
        },
      }),
      expect.anything()
    );
  });
  it('indexes a source link attached to existing text', async () => {
    existingDocument(draft);
    const update = vi
      .spyOn(ResourceModel, 'updateOne')
      .mockResolvedValue({ matchedCount: 1 } as never);
    const linked = documentSaveSchema.parse({
      ...draft,
      content: {
        type: 'doc',
        content: [
          {
            ...paragraph,
            content: [
              {
                type: 'text',
                text: 'Private reflection',
                marks: [
                  {
                    type: documentSourceLink,
                    attrs: { address, label: 'Test collection · 12' },
                  },
                ],
              },
            ],
          },
        ],
      },
    });
    const verify = vi.fn().mockResolvedValue(true);
    await saveDocument(id, owner, linked, verify);
    expect(verify).toHaveBeenCalledWith(address);
    expect(update).toHaveBeenCalledWith(expect.anything(), {
      $set: {
        documentContent: { ...linked, revision: 5 },
        citationTargets: [
          {
            key: bookPassageKey(address),
            blockId,
            excerpt: expect.any(String),
          },
        ],
      },
    });
  });
  it('clears the backlink when linked writing is deleted', async () => {
    const linked = documentLink({
      kind: 'document',
      fileId: String(new Types.ObjectId()),
    });
    existingDocument(linked);
    const update = vi
      .spyOn(ResourceModel, 'updateOne')
      .mockResolvedValue({ matchedCount: 1 } as never);
    const remaining = {
      ...draft,
      content: {
        type: 'doc',
        content: [
          {
            ...paragraph,
            content: [{ type: 'text', text: 'Remaining writing' }],
          },
        ],
      },
    };
    expect(documentCitations(linked.content)).toHaveLength(1);
    expect(documentCitations(remaining.content)).toHaveLength(0);
    await saveDocument(id, owner, remaining);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        'documentContent.revision': { $eq: draft.revision },
      }),
      {
        $set: {
          documentContent: { ...remaining, revision: draft.revision + 1 },
        },
        $unset: { citationTargets: 1 },
      }
    );
  });
  it('clears the backlink when an inserted citation is deleted', async () => {
    existingDocument(citingDraft);
    const update = vi
      .spyOn(ResourceModel, 'updateOne')
      .mockResolvedValue({ matchedCount: 1 } as never);
    expect(documentCitations(citingDraft.content)).toHaveLength(1);
    await saveDocument(id, owner, draft);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        'documentContent.revision': { $eq: draft.revision },
      }),
      {
        $set: { documentContent: { ...draft, revision: draft.revision + 1 } },
        $unset: { citationTargets: 1 },
      }
    );
  });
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
      { $set: { documentContent: saved }, $unset: { citationTargets: 1 } }
    );
  });

  it('writes a provider-defined citation and its lookup key in one accepted revision', async () => {
    existingDocument(draft);
    const update = vi
      .spyOn(ResourceModel, 'updateOne')
      .mockResolvedValue({ matchedCount: 1 } as never);
    const verify = vi.fn().mockResolvedValue(true);
    expect(documentSaveSchema.safeParse(citingDraft).success).toBe(true);
    const saved = await saveDocument(id, owner, citingDraft, verify);
    expect(verify).toHaveBeenCalledExactlyOnceWith(address);
    expect(update).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        userId: { $eq: owner },
        'documentContent.revision': { $eq: 4 },
      }),
      {
        $set: {
          documentContent: saved,
          citationTargets: [
            {
              key: bookPassageKey(address),
              blockId,
              excerpt: expect.any(String),
            },
          ],
        },
      }
    );
  });

  it('indexes two citing blocks for one source without verifying the same target twice', async () => {
    existingDocument(draft);
    const update = vi
      .spyOn(ResourceModel, 'updateOne')
      .mockResolvedValue({ matchedCount: 1 } as never);
    const verify = vi.fn().mockResolvedValue(true);
    const secondBlock = '00000000-0000-4000-8000-000000000002';
    const linked = documentSaveSchema.parse({
      ...draft,
      content: {
        type: 'doc',
        content: [
          {
            ...paragraph,
            content: [
              {
                type: 'text',
                text: 'First point',
                marks: [
                  {
                    type: documentSourceLink,
                    attrs: { address, label: 'Source' },
                  },
                ],
              },
            ],
          },
          {
            type: 'paragraph',
            attrs: { id: secondBlock },
            content: [
              {
                type: 'text',
                text: 'Second point',
                marks: [
                  {
                    type: documentSourceLink,
                    attrs: { address, label: 'Source' },
                  },
                ],
              },
            ],
          },
        ],
      },
    });
    await saveDocument(id, owner, linked, verify);
    expect(verify).toHaveBeenCalledExactlyOnceWith(address);
    expect(update).toHaveBeenCalledWith(expect.anything(), {
      $set: {
        documentContent: { ...linked, revision: 5 },
        citationTargets: [
          { key: bookPassageKey(address), blockId, excerpt: 'First point' },
          {
            key: bookPassageKey(address),
            blockId: secondBlock,
            excerpt: 'Second point',
          },
        ],
      },
    });
  });

  it('skips the write for a stale or unverified new citation', async () => {
    const existing = existingDocument({ ...draft, revision: 5 });
    const update = vi.spyOn(ResourceModel, 'updateOne');
    const verify = vi.fn().mockResolvedValue(false);
    await expect(
      saveDocument(id, owner, citingDraft, verify)
    ).rejects.toMatchObject({ statusCode: CONFLICT });
    existing.mockReturnValue({
      lean: async () => ({ documentContent: draft }),
    } as never);
    await expect(
      saveDocument(id, owner, citingDraft, verify)
    ).rejects.toMatchObject({ statusCode: 422 });
    expect(update).not.toHaveBeenCalled();
  });

  it('queries only the owner’s active files and returns the citing block', async () => {
    const query = {
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: async () => [
        {
          _id: id,
          name: 'Notes',
          citationTargets: [
            { key: bookPassageKey(address), blockId, excerpt: 'Notes' },
          ],
        },
      ],
    };
    const find = vi
      .spyOn(ResourceModel, 'find')
      .mockReturnValue(query as never);
    await expect(findDocumentBacklinks(owner, address)).resolves.toEqual([
      { id: String(id), name: 'Notes', blockId, excerpt: 'Notes' },
    ]);
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: { $eq: owner },
        deleted: false,
        'citationTargets.key': { $eq: bookPassageKey(address) },
      }),
      { name: 1, citationTargets: 1 }
    );
  });

  it('returns distinct citing blocks in document order without unrelated targets', async () => {
    const secondBlock = '00000000-0000-4000-8000-000000000002';
    const key = bookPassageKey(address);
    vi.spyOn(ResourceModel, 'find').mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: async () => [
        {
          _id: id,
          name: 'Notes',
          citationTargets: [
            { key, blockId, excerpt: 'First reflection' },
            { key: 'unrelated', blockId: secondBlock },
            { key, blockId: secondBlock, excerpt: 'Second reflection' },
          ],
        },
      ],
    } as never);
    await expect(findDocumentBacklinks(owner, address)).resolves.toEqual([
      { id: String(id), name: 'Notes', blockId, excerpt: 'First reflection' },
      {
        id: String(id),
        name: 'Notes',
        blockId: secondBlock,
        excerpt: 'Second reflection',
      },
    ]);
  });

  it('reads all matches from an older single-block index without changing the Document', async () => {
    const secondBlock = '00000000-0000-4000-8000-000000000002';
    const legacyContent = {
      ...draft,
      content: {
        type: 'doc',
        content: [
          {
            ...paragraph,
            content: [
              {
                type: 'text',
                text: 'First',
                marks: [
                  {
                    type: documentSourceLink,
                    attrs: { address, label: 'Source' },
                  },
                ],
              },
            ],
          },
          {
            type: 'paragraph',
            attrs: { id: secondBlock },
            content: [
              {
                type: 'text',
                text: 'Second',
                marks: [
                  {
                    type: documentSourceLink,
                    attrs: { address, label: 'Source' },
                  },
                ],
              },
            ],
          },
        ],
      },
    };
    const find = vi.spyOn(ResourceModel, 'find');
    find.mockReturnValueOnce({
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: async () => [
        {
          _id: id,
          name: 'Legacy notes',
          citationTargets: [{ key: bookPassageKey(address), blockId }],
        },
      ],
    } as never);
    find.mockReturnValueOnce({
      lean: async () => [{ _id: id, documentContent: legacyContent }],
    } as never);
    await expect(findDocumentBacklinks(owner, address)).resolves.toEqual([
      { id: String(id), name: 'Legacy notes', blockId, excerpt: 'First' },
      {
        id: String(id),
        name: 'Legacy notes',
        blockId: secondBlock,
        excerpt: 'Second',
      },
    ]);
    expect(find).toHaveBeenLastCalledWith(
      expect.objectContaining({
        userId: { $eq: owner },
        deleted: false,
        _id: { $in: [id] },
      }),
      { documentContent: 1 }
    );
  });

  it('hides a legacy match if its Document becomes unavailable before content is read', async () => {
    const find = vi.spyOn(ResourceModel, 'find');
    find.mockReturnValueOnce({
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: async () => [
        {
          _id: id,
          name: 'Hidden notes',
          citationTargets: [{ key: bookPassageKey(address), blockId }],
        },
      ],
    } as never);
    find.mockReturnValueOnce({ lean: async () => [] } as never);
    await expect(findDocumentBacklinks(owner, address)).resolves.toEqual([]);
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
                  attrs: { fontFamily: 'Georgia', fontSize: 20, color: 'blue' },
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
    const invalidColor = makeDoc(1);
    invalidColor.content.content[0].content[0].marks[0].attrs.color =
      'javascript:alert(1)';
    expect(documentSaveSchema.safeParse(invalidColor).success).toBe(false);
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
