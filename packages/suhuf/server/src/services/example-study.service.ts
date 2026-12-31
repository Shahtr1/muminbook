import { Types } from 'mongoose';
import {
  bookAnnotationText,
  matchBookAnnotationText,
  type NativeDocument,
} from '@muminbook/core';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import {
  ExampleStudyModel,
  type ExampleStudy,
} from '../models/example-study.model.js';
import SuhufModel from '../models/suhuf.model.js';
import { SuhufAnnotationModel } from '../models/annotation.model.js';
import { workspaceFileIds } from './file-ownership.service.js';
import { createAnnotationSchema } from '../schemas/annotation.schema.js';
import {
  buildExampleConfig,
  buildExampleDocuments,
  exampleTitle,
  studyFileNames,
  type StudyPassage,
  type StudySources,
} from '../seed/example-study.js';

export interface ExampleStudyServices {
  resolvePassage: (
    source: string,
    uuid: number,
    quotation: boolean
  ) => Promise<StudyPassage | undefined>;
  provisionFiles: (
    owner: PrimaryId,
    folder: PrimaryId,
    name: string,
    files: readonly { id: PrimaryId; name: string; draft: NativeDocument }[]
  ) => Promise<void>;
  openWindow: (workspace: PrimaryId, window: PrimaryId) => Promise<boolean>;
  hasWindow: (window: PrimaryId) => Promise<boolean>;
  hasCapacity: () => Promise<boolean>;
}

export async function ensureExampleStudy(
  owner: PrimaryId,
  services: ExampleStudyServices
) {
  const existing = await ExampleStudyModel.findById(owner).lean();
  if (existing?.completedAt) return;
  if (existing && (await services.hasWindow(existing.windowId))) {
    await ExampleStudyModel.updateOne(
      { _id: { $eq: owner } },
      { $set: { completedAt: new Date() } }
    );
    return;
  }
  if (!(await services.hasCapacity())) return;
  const [arabic, worship, guidance, path, commentary, guidanceCommentary] =
    await Promise.all([
      services.resolvePassage('indopak', 5, true),
      services.resolvePassage('sahih', 5, true),
      services.resolvePassage('sahih', 6, true),
      services.resolvePassage('sahih', 7, true),
      services.resolvePassage('ibn-kathir', 5, true),
      services.resolvePassage('ibn-kathir', 6, false),
    ]);
  if (
    !arabic?.quotationText ||
    !worship?.quotationText ||
    !guidance?.quotationText ||
    !path?.quotationText ||
    !commentary?.quotationText ||
    !guidanceCommentary
  )
    return;
  const sources = {
    arabic,
    worship,
    guidance,
    path,
    commentary,
    guidanceCommentary,
  };
  const marker =
    existing ??
    (await ExampleStudyModel.findOneAndUpdate(
      { _id: { $eq: owner } },
      {
        $setOnInsert: {
          workspaceId: new Types.ObjectId(),
          windowId: new Types.ObjectId(),
          folderId: new Types.ObjectId(),
          fileIds: studyFileNames.map(() => new Types.ObjectId()),
          annotationIds: Array.from({ length: 4 }, () => new Types.ObjectId()),
        },
      },
      { upsert: true, returnDocument: 'after' }
    ).lean());
  if (!marker || marker.completedAt) return;
  // Claim provisioning across app servers; a failed request releases its claim,
  // and a crashed process can be retried once the lease expires.
  const token = new Types.ObjectId();
  const claim = await ExampleStudyModel.updateOne(
    {
      _id: { $eq: owner },
      completedAt: { $exists: false },
      $or: [
        { provisioningUntil: { $exists: false } },
        { provisioningUntil: { $lte: new Date() } },
      ],
    },
    {
      $set: {
        provisioningToken: token,
        provisioningUntil: new Date(Date.now() + 120_000),
      },
    }
  );
  if (!claim.modifiedCount) return;
  try {
    await populateExampleStudy(owner, marker, services, sources);
  } finally {
    await ExampleStudyModel.updateOne(
      { _id: { $eq: owner }, provisioningToken: { $eq: token } },
      { $unset: { provisioningToken: '', provisioningUntil: '' } }
    );
  }
}

async function populateExampleStudy(
  owner: PrimaryId,
  marker: ExampleStudy,
  services: ExampleStudyServices,
  sources: StudySources
) {
  const { arabic, worship, guidance, commentary } = sources;
  const ids = marker.fileIds.map(String);
  const documents = buildExampleDocuments(ids, sources).map(
    (document, index) => ({
      ...document,
      id: marker.fileIds[index],
    })
  );
  // Supporting documents must exist before the main study's precise location link.
  await services.provisionFiles(owner, marker.folderId, exampleTitle, [
    ...documents.slice(1),
    documents[0],
  ]);
  const annotations = [
    {
      passage: worship,
      comment:
        'Example Study — Observe the connection between worship and seeking help. Compare the Arabic and the commentary.',
    },
    { passage: guidance, comment: '' },
    { passage: arabic, comment: '' },
    {
      passage: commentary,
      comment:
        'Example Study — Read Ibn Kathir’s discussion of worship and seeking help, then follow the cited evidence.',
    },
  ];
  for (const [index, { passage, comment }] of annotations.entries()) {
    const address = passage.citation.address;
    if (!('edition' in address) || !passage.quotationText)
      throw new Error('Example annotation source unavailable');
    const fullText = bookAnnotationText(passage.quotationText, address.kind);
    const selected =
      address.kind === 'commentary'
        ? fullText.split('\n')[0].slice(0, 180)
        : fullText;
    const input = createAnnotationSchema.parse({
      source: address.source,
      passage: passage.uuid,
      selectedText: selected,
      textOffset: 0,
      color: 'yellow',
      comment,
    });
    const match = matchBookAnnotationText(fullText, selected, 0);
    if (match.status !== 'matched')
      throw new Error('Example annotation could not be resolved');
    await SuhufAnnotationModel.updateOne(
      { _id: { $eq: marker.annotationIds[index] }, owner: { $eq: owner } },
      {
        $setOnInsert: {
          source: address.source,
          edition: address.edition,
          kind: address.kind,
          passage: address.passage,
          uuid: passage.uuid,
          label: `${passage.citation.label} (Example Study)`,
          selectedText: fullText.slice(match.offset, match.end),
          offset: match.offset,
          textOffset: input.textOffset,
          color: input.color,
          comment: input.comment,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { upsert: true, timestamps: false }
    );
  }
  const config = buildExampleConfig(String(marker.folderId), ids, sources);
  await SuhufModel.updateOne(
    { _id: { $eq: marker.workspaceId }, userId: { $eq: owner } },
    {
      $setOnInsert: {
        title: exampleTitle,
        config,
        fileIds: workspaceFileIds(config),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    },
    { upsert: true, timestamps: false }
  );
  if (!(await services.openWindow(marker.workspaceId, marker.windowId))) return;
  await ExampleStudyModel.updateOne(
    { _id: { $eq: owner } },
    { $set: { completedAt: new Date() } }
  );
}
