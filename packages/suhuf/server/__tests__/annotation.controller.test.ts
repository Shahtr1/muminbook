import { beforeEach, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import type { Request, Response, NextFunction } from 'express';
import { getUserId } from '@muminbook/server/requestOwner';
import { SuhufAnnotationModel } from '../models/annotation.model.js';
import {
  createAnnotationHandler,
  deleteAnnotationHandler,
  listAnnotationsHandler,
  updateAnnotationHandler,
} from '../controllers/annotation.controller.js';

vi.mock('@muminbook/server/requestOwner');
vi.mock('../models/annotation.model.js');

const owner = new mongoose.Types.ObjectId();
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
  request = {
    body: {
      source: 'sahih',
      passage: 1,
      selectedText: 'Entirely Merciful',
      color: 'yellow',
      comment: 'Review this wording',
    },
    query: { source: 'sahih' },
    params: { id: new mongoose.Types.ObjectId().toHexString() },
  };
  response = {
    set: vi.fn().mockReturnThis(),
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  next = vi.fn();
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
  request.query = { cursor: new mongoose.Types.ObjectId().toHexString() };
  await listAnnotationsHandler(resolvePassage)(
    request as Request,
    response as Response,
    next
  );
  expect(SuhufAnnotationModel.find).toHaveBeenCalledWith({
    owner: { $eq: owner },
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
    { _id: { $eq: request.params!.id }, owner: { $eq: owner } },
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
    { _id: { $eq: request.params!.id }, owner: { $eq: owner } },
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
