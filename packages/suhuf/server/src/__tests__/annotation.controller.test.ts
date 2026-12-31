import SuhufModel from '../models/suhuf.model.js';
import { beforeEach, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import type { Request, Response, NextFunction } from 'express';
import { getUserId } from '@muminbook/server/requestOwner';
import { SuhufAnnotationModel } from '../models/annotation.model.js';
import {
  createAnnotationHandler,
  createBookmarkHandler,
  deleteAnnotationHandler,
  listAnnotationsHandler,
  updateAnnotationHandler,
} from '../controllers/annotation.controller.js';

vi.mock('@muminbook/server/requestOwner');
vi.mock('../models/annotation.model.js');
vi.mock('../models/suhuf.model.js');

const owner = new mongoose.Types.ObjectId();
const workspaceId = new mongoose.Types.ObjectId().toHexString();
const citation = {
  citation: {
    address: {
      source: 'sahih',
      edition: 'translation:2',
      kind: 'ayah',
      passage: '1',
    },
    label: 'Saheeh International · 1:1',
  },
  quotationText: 'In the name of Allah, the Entirely Merciful.',
};
const resolvePassage = vi.fn(async () => citation);
let request: Partial<Request>;
let response: Partial<Response>;
let next: NextFunction;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getUserId).mockResolvedValue(owner);
  vi.mocked(SuhufModel.exists).mockResolvedValue({ _id: workspaceId });
  request = {
    body: {
      source: 'sahih',
      passage: 1,
      selectedText: 'Entirely Merciful',
      color: 'yellow',
      comment: 'Review this wording',
    },
    query: { workspaceId, source: 'sahih' },
    params: { id: new mongoose.Types.ObjectId().toHexString() },
  };
  response = {
    set: vi.fn().mockReturnThis(),
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  next = vi.fn();
});

it.each([true, false])(
  'checks hadith section text before saving (available: %s)',
  async (available) => {
    const text = 'A repeated phrase.\n\nA repeated phrase.';
    const source = 'sahih-bukhari';
    const resolve = vi.fn(async () => ({
      citation: {
        address: {
          source,
          kind: 'hadith',
          passage: '65065',
          edition: 'hadeethenc:en:1:fixture',
        },
        label: 'Sahih al-Bukhari 18',
      },
      quotationText: 'Narration text',
      annotationSections: available ? { explanation: text } : {},
    }));
    request.body = {
      source,
      passage: 65065,
      language: 'en',
      section: 'explanation',
      selectedText: 'A repeated phrase.',
      textOffset: 'A repeated phrase. '.length,
      color: 'yellow',
      comment: '',
    };
    vi.mocked(SuhufAnnotationModel.create).mockResolvedValue({
      _id: 'saved',
    } as never);
    await createAnnotationHandler(resolve)(
      request as Request,
      response as Response,
      next
    );
    expect(resolve).toHaveBeenCalledWith(source, 65065, true, 'en');
    if (!available) {
      expect(SuhufAnnotationModel.create).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalled();
      return;
    }
    expect(SuhufAnnotationModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        owner,
        section: 'explanation',
        selectedText: 'A repeated phrase.',
        offset: text.lastIndexOf('A repeated phrase.'),
      })
    );
    expect(response.status).toHaveBeenCalledWith(201);
  }
);

it('saves a private bookmark for the resolved passage without copying source text', async () => {
  const lean = vi.fn().mockResolvedValue({ _id: 'bookmark', type: 'bookmark' });
  vi.mocked(SuhufAnnotationModel.findOneAndUpdate).mockReturnValue({
    lean,
  } as never);
  request.body = { source: 'sahih', passage: 1 };
  await createBookmarkHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.findOneAndUpdate).toHaveBeenCalledWith(
    expect.objectContaining({
      owner: { $eq: owner },
      workspaceId: { $eq: workspaceId },
      source: { $eq: 'sahih' },
      uuid: { $eq: 1 },
    }),
    expect.objectContaining({
      $setOnInsert: expect.objectContaining({
        type: 'bookmark',
        selectedText: '',
      }),
    }),
    expect.objectContaining({ upsert: true })
  );
  expect(response.status).toHaveBeenCalledWith(201);
});

it('rejects a bookmark when the passage cannot be resolved', async () => {
  request.body = { source: 'sahih', passage: 1 };
  await createBookmarkHandler(async () => undefined)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.findOneAndUpdate).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalled();
});

it('filters bookmarks by owner, source, and passage before pagination', async () => {
  const lean = vi.fn().mockResolvedValue([]);
  const limit = vi.fn(() => ({ lean }));
  const sort = vi.fn(() => ({ limit }));
  vi.mocked(SuhufAnnotationModel.find).mockReturnValue({ sort } as never);
  request.query = {
    workspaceId,
    source: 'sahih',
    passage: '1',
    type: 'bookmark',
  };
  await listAnnotationsHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.find).toHaveBeenCalledWith({
    owner: { $eq: owner },
    workspaceId: { $eq: workspaceId },
    source: { $eq: 'sahih' },
    uuid: { $eq: 1 },
    type: { $eq: 'bookmark' },
  });
  expect(response.json).toHaveBeenCalledWith({ items: [], nextCursor: null });
});

it('saves only verified words with the current source edition and owner', async () => {
  vi.mocked(SuhufAnnotationModel.create).mockResolvedValue({
    _id: 'saved',
  } as never);
  await createAnnotationHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.create).toHaveBeenCalledWith(
    expect.objectContaining({
      owner,
      source: 'sahih',
      edition: 'translation:2',
      selectedText: 'Entirely Merciful',
      offset: citation.quotationText.indexOf('Entirely Merciful'),
      comment: 'Review this wording',
    })
  );
  expect(response.status).toHaveBeenCalledWith(201);
});

it('rejects wording absent from the resolved edition', async () => {
  request.body.selectedText = 'Not in the source';
  await createAnnotationHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.create).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalled();
});

it('returns a previous save for the same owner and request before creating anything', async () => {
  const requestId = '522ae202-25c3-4e6b-8600-c6b702e81295';
  request.body.requestId = requestId;
  const saved = { _id: 'saved', requestId };
  vi.mocked(SuhufAnnotationModel.findOne).mockReturnValue({
    lean: vi.fn().mockResolvedValue(saved),
  } as never);
  await createAnnotationHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.findOne).toHaveBeenCalledWith({
    owner: { $eq: owner },
    workspaceId: { $eq: workspaceId },
    requestId: { $eq: requestId },
  });
  expect(resolvePassage).not.toHaveBeenCalled();
  expect(SuhufAnnotationModel.create).not.toHaveBeenCalled();
  expect(response.json).toHaveBeenCalledWith(saved);
});

it('rejects another annotation when the account has reached its limit', async () => {
  vi.mocked(SuhufAnnotationModel.countDocuments).mockReturnValue({
    limit: vi.fn().mockResolvedValue(10_000),
  } as never);
  await createAnnotationHandler(resolvePassage, (_owner, save) => save())(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.create).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledWith(
    expect.objectContaining({ statusCode: 409 })
  );
});

it.each(['', 'A note about the commentary'])(
  'saves a wrapped selection from the displayed commentary',
  async (comment) => {
    resolvePassage.mockResolvedValueOnce({
      citation: {
        address: {
          ...citation.citation.address,
          source: 'ibn-kathir',
          kind: 'commentary',
        },
        label: 'Ibn Kathir',
      },
      quotationText:
        '<h2>The opening</h2><p>It is called <em>Umm</em> Al-Kitab &amp; more.</p>',
    });
    request.body = {
      ...request.body,
      source: 'ibn-kathir',
      selectedText: 'called Umm\nAl-Kitab & more',
      comment,
    };
    await createAnnotationHandler(resolvePassage)(
      request as Request,
      response as Response,
      next
    );
    expect(SuhufAnnotationModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        source: 'ibn-kathir',
        offset: 'The opening\n\nIt is '.length,
        selectedText: 'called Umm Al-Kitab & more',
        comment,
      })
    );
    expect(response.status).toHaveBeenCalledWith(201);
  }
);

it('rejects repeated wording because its location would be ambiguous', async () => {
  resolvePassage.mockResolvedValueOnce({
    ...citation,
    quotationText: 'Allah and Allah',
  });
  request.body.selectedText = 'Allah';
  await createAnnotationHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.create).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalled();
});

it('uses the reader position to verify the selected occurrence of repeated wording', async () => {
  resolvePassage.mockResolvedValueOnce({
    ...citation,
    quotationText: 'Allah\n   and Allah',
  });
  request.body.selectedText = 'Allah';
  request.body.textOffset = 'Allah and '.length;
  await createAnnotationHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.create).toHaveBeenCalledWith(
    expect.objectContaining({
      selectedText: 'Allah',
      offset: 'Allah\n   and '.length,
      textOffset: 'Allah and '.length,
    })
  );
  expect(response.status).toHaveBeenCalledWith(201);
});

it('rejects an occurrence position that points to different wording', async () => {
  request.body.textOffset = 0;
  await createAnnotationHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.create).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledWith(expect.any(Error));
});

it('lists only owned annotations and marks an older edition for review', async () => {
  const lean = vi.fn().mockResolvedValue([
    {
      _id: new mongoose.Types.ObjectId(),
      source: 'sahih',
      uuid: 1,
      edition: 'translation:1',
    },
  ]);
  const limit = vi.fn(() => ({ lean }));
  const sort = vi.fn(() => ({ limit }));
  vi.mocked(SuhufAnnotationModel.find).mockReturnValue({ sort } as never);
  await listAnnotationsHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.find).toHaveBeenCalledWith({
    owner: { $eq: owner },
    workspaceId: { $eq: workspaceId },
    source: { $eq: 'sahih' },
  });
  expect(response.json).toHaveBeenCalledWith({
    items: [
      expect.objectContaining({ edition: 'translation:1', status: 'changed' }),
    ],
    nextCursor: null,
  });
});

it('still lists annotations when their source is unavailable', async () => {
  const lean = vi.fn().mockResolvedValue([
    {
      _id: new mongoose.Types.ObjectId(),
      source: 'sahih',
      uuid: 1,
      edition: 'translation:1',
    },
  ]);
  const limit = vi.fn(() => ({ lean }));
  vi.mocked(SuhufAnnotationModel.find).mockReturnValue({
    sort: () => ({ limit }),
  } as never);
  resolvePassage.mockRejectedValueOnce(new Error('Edition unavailable'));
  await listAnnotationsHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(response.json).toHaveBeenCalledWith({
    items: [expect.objectContaining({ status: 'changed' })],
    nextCursor: null,
  });
});

it('deletes by annotation id and owner together', async () => {
  vi.mocked(SuhufAnnotationModel.deleteOne).mockResolvedValue({
    deletedCount: 1,
  } as never);
  await deleteAnnotationHandler(request as Request, response as Response, next);
  expect(SuhufAnnotationModel.deleteOne).toHaveBeenCalledWith({
    _id: { $eq: request.params!.id },
    owner: { $eq: owner },
    workspaceId: { $eq: workspaceId },
  });
});

it('pages all owned books by a validated cursor without exposing other accounts', async () => {
  const rows = Array.from({ length: 101 }, () => ({
    _id: new mongoose.Types.ObjectId(),
    source: 'sahih',
    uuid: 1,
    edition: 'translation:2',
  }));
  const lean = vi.fn().mockResolvedValue(rows);
  const limit = vi.fn(() => ({ lean }));
  const sort = vi.fn(() => ({ limit }));
  vi.mocked(SuhufAnnotationModel.find).mockReturnValue({ sort } as never);
  request.query = {
    workspaceId,
    cursor: new mongoose.Types.ObjectId().toHexString(),
  };
  await listAnnotationsHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.find).toHaveBeenCalledWith({
    owner: { $eq: owner },
    workspaceId: { $eq: workspaceId },
    _id: { $lt: request.query.cursor },
  });
  expect(limit).toHaveBeenCalledWith(101);
  expect(response.json).toHaveBeenCalledWith({
    items: expect.arrayContaining([
      expect.objectContaining({ status: 'current' }),
    ]),
    nextCursor: String(rows[99]._id),
  });
  expect(vi.mocked(response.json).mock.calls[0][0].items).toHaveLength(100);
});

it('updates only an annotation owned by the signed-in account', async () => {
  request.body = { comment: 'A revised question' };
  const lean = vi.fn().mockResolvedValue({ comment: 'A revised question' });
  vi.mocked(SuhufAnnotationModel.findOneAndUpdate).mockReturnValue({
    lean,
  } as never);
  await updateAnnotationHandler(request as Request, response as Response, next);
  expect(SuhufAnnotationModel.findOneAndUpdate).toHaveBeenCalledWith(
    {
      _id: { $eq: request.params!.id },
      owner: { $eq: owner },
      workspaceId: { $eq: workspaceId },
    },
    { $set: { comment: 'A revised question' } },
    { returnDocument: 'after' }
  );
});

it('allows clearing a comment while updating the annotation color', async () => {
  request.body = { color: 'yellow', comment: '' };
  vi.mocked(SuhufAnnotationModel.findOneAndUpdate).mockReturnValue({
    lean: vi.fn().mockResolvedValue({ color: 'yellow', comment: '' }),
  } as never);

  await updateAnnotationHandler(request as Request, response as Response, next);

  expect(SuhufAnnotationModel.findOneAndUpdate).toHaveBeenCalledWith(
    {
      _id: { $eq: request.params!.id },
      owner: { $eq: owner },
      workspaceId: { $eq: workspaceId },
    },
    { $set: { color: 'yellow', comment: '' } },
    { returnDocument: 'after' }
  );
});

it.each([
  {},
  { comment: { value: 'Not a string' } },
  { owner: 'another-account' },
])('rejects an invalid annotation update before writing', async (body) => {
  request.body = body;
  await updateAnnotationHandler(request as Request, response as Response, next);
  expect(SuhufAnnotationModel.findOneAndUpdate).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledWith(expect.any(Error));
});

it('rejects an annotation request without a workspace or for an unowned workspace', async () => {
  request.query = {};
  await listAnnotationsHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(next).toHaveBeenCalled();
  expect(SuhufAnnotationModel.find).not.toHaveBeenCalled();

  vi.mocked(SuhufModel.exists).mockResolvedValueOnce(null);
  request.query = { workspaceId };
  await createAnnotationHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufModel.exists).toHaveBeenCalledWith({
    _id: { $eq: workspaceId },
    userId: { $eq: owner },
  });
  expect(SuhufAnnotationModel.create).not.toHaveBeenCalled();
});

it('removes an annotation if deletion wins while the save is in flight', async () => {
  const id = new mongoose.Types.ObjectId();
  vi.mocked(SuhufAnnotationModel.create).mockResolvedValue({
    _id: id,
  } as never);
  vi.mocked(SuhufModel.exists)
    .mockResolvedValueOnce({ _id: workspaceId })
    .mockResolvedValueOnce(null);
  await createAnnotationHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.deleteOne).toHaveBeenCalledWith({
    _id: { $eq: id },
    owner: { $eq: owner },
    workspaceId: { $eq: workspaceId },
  });
  expect(next).toHaveBeenCalledWith(
    expect.objectContaining({ statusCode: 404 })
  );
  expect(response.json).not.toHaveBeenCalled();
});
