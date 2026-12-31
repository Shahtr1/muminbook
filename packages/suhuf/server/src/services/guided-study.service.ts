import { Types } from 'mongoose';
import {
  bookAnnotationText,
  matchBookAnnotationText,
  type NativeDocument,
} from '@muminbook/core';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import {
  GuidedStudyModel,
  type GuidedStudy,
} from '../models/guided-study.model.js';
import SuhufModel from '../models/suhuf.model.js';
import { SuhufAnnotationModel } from '../models/annotation.model.js';
import { workspaceFileIds } from './file-ownership.service.js';
import { createAnnotationSchema } from '../schemas/annotation.schema.js';
import {
  buildStudyConfig,
  buildStudyDocuments,
  studyTitle,
  studyFolderName,
  studyFileNames,
  studyPassageIds,
  type StudyPassage,
  type StudySources,
} from '../seed/guided-study.js';

export interface GuidedStudyServices {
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

export async function ensureGuidedStudy(
  owner: PrimaryId,
  services: GuidedStudyServices
) {
  const existing = await GuidedStudyModel.findById(owner).lean();
  if (existing?.completedAt) return;
  if (existing && (await services.hasWindow(existing.windowId))) {
    await GuidedStudyModel.updateOne(
      { _id: { $eq: owner } },
      { $set: { completedAt: new Date() } }
    );
    return;
  }
  if (!(await services.hasCapacity())) return;
  const passages = await Promise.all(
    Object.entries(studyPassageIds).map(
      async ([source, uuid]) =>
        [source, await services.resolvePassage(source, uuid, true)] as const
    )
  );
  if (!passages.every(([, passage]) => passage?.quotationText?.trim())) return;
  const sources = Object.fromEntries(passages) as StudySources;
  const marker =
    existing ??
    (await GuidedStudyModel.findOneAndUpdate(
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
  const claim = await GuidedStudyModel.updateOne(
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
    await populateGuidedStudy(owner, marker, services, sources);
  } finally {
    await GuidedStudyModel.updateOne(
      { _id: { $eq: owner }, provisioningToken: { $eq: token } },
      { $unset: { provisioningToken: '', provisioningUntil: '' } }
    );
  }
}

async function populateGuidedStudy(
  owner: PrimaryId,
  marker: GuidedStudy,
  services: GuidedStudyServices,
  sources: StudySources
) {
  const ids = marker.fileIds.map(String);
  const documents = buildStudyDocuments(ids, sources).map(
    (document, index) => ({
      ...document,
      id: marker.fileIds[index],
    })
  );
  // Write the text of both anchored destinations before saving their incoming links.
  await services.provisionFiles(owner, marker.folderId, studyFolderName, [
    ...documents.slice(1, 5),
    documents[6],
    documents[5],
    documents[0],
  ]);
  const annotations = [
    {
      passage: sources.sahih,
      comment:
        'Calling Upon Allah — What does Allah ask of His servants after telling them that He answers supplication?',
    },
    { passage: sources.indopak, comment: '' },
    {
      passage: sources['ibn-kathir'],
      comment:
        'Calling Upon Allah — Find the narration about haste and compare the wordings from al-Bukhari and Muslim.',
    },
    { passage: sources['sahih-bukhari'], comment: '' },
  ];
  for (const [index, { passage, comment }] of annotations.entries()) {
    const address = passage.citation.address;
    if (!('edition' in address) || !passage.quotationText)
      throw new Error('Study annotation source unavailable');
    const fullText = bookAnnotationText(passage.quotationText, address.kind);
    const selected =
      address.source === 'indopak'
        ? fullText
            .trim()
            .split(/[ \t\r\n\f]+/u)
            .slice(0, 4)
            .join(' ')
        : address.kind === 'ayah'
          ? fullText
          : fullText.trimStart().split('\n')[0].slice(0, 180).trimEnd();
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
      throw new Error('Study annotation could not be resolved');
    await SuhufAnnotationModel.updateOne(
      {
        _id: { $eq: marker.annotationIds[index] },
        owner: { $eq: owner },
        workspaceId: { $eq: marker.workspaceId },
      },
      {
        $setOnInsert: {
          source: address.source,
          edition: address.edition,
          kind: address.kind,
          passage: address.passage,
          uuid: passage.uuid,
          label: passage.citation.label,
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
  const bookmark = sources.indopak;
  const address = bookmark.citation.address;
  if (!('edition' in address))
    throw new Error('Study bookmark source unavailable');
  await SuhufAnnotationModel.updateOne(
    {
      owner: { $eq: owner },
      workspaceId: { $eq: marker.workspaceId },
      source: { $eq: address.source },
      uuid: { $eq: bookmark.uuid },
      type: { $eq: 'bookmark' },
    },
    {
      $setOnInsert: {
        type: 'bookmark',
        edition: address.edition,
        kind: address.kind,
        passage: address.passage,
        label: bookmark.citation.label,
        selectedText: '',
        offset: 0,
        color: 'yellow',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    },
    { upsert: true, timestamps: false }
  );
  const config = buildStudyConfig(String(marker.folderId), ids, sources);
  await SuhufModel.updateOne(
    { _id: { $eq: marker.workspaceId }, userId: { $eq: owner } },
    {
      $setOnInsert: {
        title: studyTitle,
        config,
        fileIds: workspaceFileIds(config),
        studyFileIds: ids,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    },
    { upsert: true, timestamps: false }
  );
  if (!(await services.openWindow(marker.workspaceId, marker.windowId))) return;
  await GuidedStudyModel.updateOne(
    { _id: { $eq: owner } },
    { $set: { completedAt: new Date() } }
  );
}
