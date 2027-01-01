import {
  bookAnnotationText,
  hadithEditionLanguage,
  matchBookAnnotationText,
  type HadithSection,
  type DocumentCitation,
  type HadithLanguage,
} from '@muminbook/core';
import {
  BAD_REQUEST,
  CONFLICT,
  CREATED,
  NOT_FOUND,
  OK,
} from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import {
  getUserId,
  type AccountStorageWrite,
} from '@muminbook/server/requestOwner';
import appAssert from '@muminbook/server/utils/appAssert';
import catchErrors from '@muminbook/server/utils/catchErrors';
import SuhufModel from '../models/suhuf.model.js';
import { SuhufAnnotationModel } from '../models/annotation.model.js';
import {
  annotationIdSchema,
  createAnnotationSchema,
  listAnnotationSchema,
  updateAnnotationSchema,
  createBookmarkSchema,
} from '../schemas/annotation.schema.js';
import { workspaceIdSchema } from '../schemas/suhuf.schema.js';

function findAnnotationWorkspace(
  owner: Awaited<ReturnType<typeof getUserId>>,
  workspaceId: string
) {
  return SuhufModel.exists({
    _id: { $eq: workspaceId },
    userId: { $eq: owner },
  });
}

async function annotationWorkspace(
  owner: Awaited<ReturnType<typeof getUserId>>,
  value: unknown
) {
  const workspaceId = workspaceIdSchema.parse(value);
  appAssert(
    await findAnnotationWorkspace(owner, workspaceId),
    NOT_FOUND,
    'Suhuf not found'
  );
  return workspaceId;
}

async function removeAnnotationAfterWorkspaceDeletion(
  owner: Awaited<ReturnType<typeof getUserId>>,
  workspaceId: string,
  id: PrimaryId
) {
  if (await findAnnotationWorkspace(owner, workspaceId)) return;
  await SuhufAnnotationModel.deleteOne({
    _id: { $eq: id },
    owner: { $eq: owner },
    workspaceId: { $eq: workspaceId },
  });
  appAssert(false, NOT_FOUND, 'Suhuf not found');
}

export type ResolveAnnotationPassage = (
  source: string,
  uuid: number,
  includeQuotation: boolean,
  language?: HadithLanguage
) => Promise<
  | {
      citation: DocumentCitation;
      quotationText?: string;
      annotationSections?: Partial<Record<HadithSection, string>>;
    }
  | undefined
>;

export const createAnnotationHandler = (
  resolvePassage: ResolveAnnotationPassage,
  withStorageWrite?: AccountStorageWrite
) =>
  catchErrors(async (req, res) => {
    const owner = await getUserId(req);
    const workspaceId = await annotationWorkspace(owner, req.query.workspaceId);
    const input = createAnnotationSchema.parse(req.body);
    const requestFilter = input.requestId && {
      owner: { $eq: owner },
      workspaceId: { $eq: workspaceId },
      requestId: { $eq: input.requestId },
    };
    res.set('Cache-Control', 'private, no-store');
    if (requestFilter) {
      const saved = await SuhufAnnotationModel.findOne(requestFilter).lean();
      if (saved) return res.status(CREATED).json(saved);
    }
    const resolved = await resolvePassage(
      input.source,
      input.passage,
      true,
      input.language
    );
    appAssert(resolved?.quotationText, NOT_FOUND, 'The passage is unavailable');
    const address = resolved.citation.address;
    appAssert('edition' in address, BAD_REQUEST, 'Select a book passage');
    const sectionText = input.section
      ? resolved.annotationSections?.[input.section]
      : resolved.quotationText;
    appAssert(sectionText, NOT_FOUND, 'The passage section is unavailable');
    const text = bookAnnotationText(sectionText, address.kind);
    const match = matchBookAnnotationText(
      text,
      input.selectedText,
      input.textOffset
    );
    appAssert(
      match.status !== 'missing',
      BAD_REQUEST,
      'Selected words do not match this edition'
    );
    appAssert(
      match.status === 'matched',
      BAD_REQUEST,
      'Select more words to identify this occurrence'
    );
    const fields = {
      owner,
      workspaceId,
      source: address.source,
      edition: address.edition,
      kind: address.kind,
      passage: address.passage,
      uuid: input.passage,
      label: resolved.citation.label,
      selectedText: text.slice(match.offset, match.end),
      offset: match.offset,
      textOffset: input.textOffset,
      ...(input.section && { section: input.section }),
      color: input.color,
      comment: input.comment,
      requestId: input.requestId,
    };
    const save = async () => {
      if (requestFilter) {
        const saved = await SuhufAnnotationModel.findOne(requestFilter).lean();
        if (saved) return saved;
      }
      if (withStorageWrite) {
        const maximum = 10_000;
        const count = await SuhufAnnotationModel.countDocuments({
          owner: { $eq: owner },
          type: { $ne: 'bookmark' },
        }).limit(maximum);
        appAssert(
          count < maximum,
          CONFLICT,
          'You can save up to 10,000 comments and highlights. Delete an annotation to add another.'
        );
      }
      return SuhufAnnotationModel.create(fields);
    };
    try {
      const saved = await (withStorageWrite
        ? withStorageWrite(owner, save)
        : save());
      await removeAnnotationAfterWorkspaceDeletion(
        owner,
        workspaceId,
        saved._id
      );
      return res.status(CREATED).json(saved);
    } catch (error) {
      if (!requestFilter || (error as { code?: number }).code !== 11000)
        throw error;
      const saved = await SuhufAnnotationModel.findOne(requestFilter).lean();
      if (!saved) throw error;
      return res.status(CREATED).json(saved);
    }
  });

export const createBookmarkHandler = (
  resolvePassage: ResolveAnnotationPassage
) =>
  catchErrors(async (req, res) => {
    const owner = await getUserId(req);
    const workspaceId = await annotationWorkspace(owner, req.query.workspaceId);
    const input = createBookmarkSchema.parse(req.body);
    const resolved = await resolvePassage(
      input.source,
      input.passage,
      false,
      input.language
    );
    appAssert(resolved, NOT_FOUND, 'The passage is unavailable');
    const address = resolved.citation.address;
    appAssert('edition' in address, BAD_REQUEST, 'Select a book passage');
    const bookmark = await SuhufAnnotationModel.findOneAndUpdate(
      {
        owner: { $eq: owner },
        workspaceId: { $eq: workspaceId },
        source: { $eq: address.source },
        uuid: { $eq: input.passage },
        type: { $eq: 'bookmark' },
      },
      {
        $setOnInsert: {
          owner,
          workspaceId,
          source: address.source,
          edition: address.edition,
          kind: address.kind,
          passage: address.passage,
          uuid: input.passage,
          label: resolved.citation.label,
          selectedText: '',
          offset: 0,
          color: 'yellow',
          comment: '',
          type: 'bookmark',
        },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean();
    if (bookmark)
      await removeAnnotationAfterWorkspaceDeletion(
        owner,
        workspaceId,
        bookmark._id
      );
    res.set('Cache-Control', 'private, no-store');
    return res.status(CREATED).json(bookmark);
  });

export const listAnnotationsHandler = (
  resolvePassage: ResolveAnnotationPassage
) =>
  catchErrors(async (req, res) => {
    const owner = await getUserId(req);
    const workspaceId = await annotationWorkspace(owner, req.query.workspaceId);
    const { source, passage, cursor, type } = listAnnotationSchema.parse(
      req.query
    );
    const annotations = await SuhufAnnotationModel.find({
      owner: { $eq: owner },
      workspaceId: { $eq: workspaceId },
      ...(type && { type: { $eq: type } }),
      ...(source && { source: { $eq: source } }),
      ...(passage !== undefined && { uuid: { $eq: passage } }),
      ...(cursor && { _id: { $lt: cursor } }),
    })
      .sort({ _id: -1 })
      .limit(101)
      .lean();
    const page = annotations.slice(0, 100);
    function editionKey(item: (typeof page)[number]) {
      const language = hadithEditionLanguage(item.edition);
      return language ? `${item.source}:${item.uuid}:${language}` : item.source;
    }
    const firstByEditionKey = new Map(
      page.map((item) => [editionKey(item), item])
    );
    const editions = new Map(
      await Promise.all(
        [...firstByEditionKey].map(async ([key, item]) => {
          const current = await resolvePassage(
            item.source,
            item.uuid,
            false,
            hadithEditionLanguage(item.edition)
          ).catch(() => undefined);
          const address = current?.citation.address;
          return [
            key,
            address && 'edition' in address ? address.edition : undefined,
          ] as const;
        })
      )
    );
    res.set('Cache-Control', 'private, no-store');
    return res.status(OK).json({
      items: page.map((annotation) => ({
        ...annotation,
        status:
          annotation.edition === editions.get(editionKey(annotation))
            ? 'current'
            : 'changed',
      })),
      nextCursor:
        annotations.length > 100 ? String(page[page.length - 1]._id) : null,
    });
  });

export const updateAnnotationHandler = catchErrors(async (req, res) => {
  const owner = await getUserId(req);
  const workspaceId = await annotationWorkspace(owner, req.query.workspaceId);
  const { id } = annotationIdSchema.parse(req.params);
  const { color, comment } = updateAnnotationSchema.parse(req.body);
  appAssert(
    color !== undefined || comment !== undefined,
    BAD_REQUEST,
    'No changes supplied'
  );
  const fields: { color?: 'yellow'; comment?: string } = {};
  if (color === 'yellow') fields.color = 'yellow';
  if (typeof comment === 'string') fields.comment = comment;
  const annotation = await SuhufAnnotationModel.findOneAndUpdate(
    {
      _id: { $eq: id },
      owner: { $eq: owner },
      workspaceId: { $eq: workspaceId },
    },
    { $set: fields },
    { returnDocument: 'after' }
  ).lean();
  appAssert(annotation, NOT_FOUND, 'Annotation not found');
  res.set('Cache-Control', 'private, no-store');
  return res.status(OK).json(annotation);
});

export const deleteAnnotationHandler = catchErrors(async (req, res) => {
  const owner = await getUserId(req);
  const workspaceId = await annotationWorkspace(owner, req.query.workspaceId);
  const { id } = annotationIdSchema.parse(req.params);
  const result = await SuhufAnnotationModel.deleteOne({
    _id: { $eq: id },
    owner: { $eq: owner },
    workspaceId: { $eq: workspaceId },
  });
  appAssert(result.deletedCount, NOT_FOUND, 'Annotation not found');
  return res.status(OK).json({ deleted: true });
});
