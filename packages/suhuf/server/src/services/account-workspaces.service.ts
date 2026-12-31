import type { PrimaryId } from '@muminbook/server/constants/ids';
import SuhufModel from '../models/suhuf.model.js';
import { QuranReadingPreferencesModel } from '../models/quran-reading-preferences.model.js';
import { SuhufAnnotationModel } from '../models/annotation.model.js';
import { ExampleStudyModel } from '../models/example-study.model.js';

export function listOwnedSuhufData(
  userId: PrimaryId
): AsyncIterable<unknown> & { close(): Promise<void> } {
  return SuhufModel.find({ userId: { $eq: userId } }, { userId: 0, __v: 0 })
    .lean()
    .cursor();
}

export function listOwnedSuhufAnnotations(
  userId: PrimaryId
): AsyncIterable<unknown> & { close(): Promise<void> } {
  return SuhufAnnotationModel.find(
    { owner: { $eq: userId } },
    { owner: 0, __v: 0 }
  )
    .lean()
    .cursor();
}

export async function deleteOwnedSuhufData(userId: PrimaryId): Promise<void> {
  await Promise.all([
    SuhufModel.deleteMany({ userId: { $eq: userId } }),
    QuranReadingPreferencesModel.deleteOne({ _id: { $eq: userId } }),
    SuhufAnnotationModel.deleteMany({ owner: { $eq: userId } }),
    ExampleStudyModel.deleteOne({ _id: { $eq: userId } }),
  ]);
}
