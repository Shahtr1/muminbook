import type { PrimaryId } from '@muminbook/server/constants/ids';
import FileType from '../fileType.js';
import SuhufModel from '../models/suhuf.model.js';
import { ExampleStudyModel } from '../models/example-study.model.js';

export async function deleteSuhuf(id: PrimaryId, userId: PrimaryId) {
  await ExampleStudyModel.updateOne(
    {
      _id: { $eq: userId },
      workspaceId: { $eq: id },
      completedAt: { $exists: false },
    },
    { $set: { completedAt: new Date() } }
  );
  return SuhufModel.deleteOne({ _id: id, userId }).exec();
}

export async function detachReadingSource(source: string): Promise<void> {
  const book = { source: { $eq: source }, fileType: FileType.Reading };
  await SuhufModel.bulkWrite([
    {
      updateMany: {
        filter: {
          'config.panels': { $elemMatch: { ...book, tabs: { $exists: true } } },
        },
        update: {
          $inc: { tabsRevision: 1 },
          $set: { 'config.panels.$[panel].fileType': FileType.None },
          $unset: {
            'config.panels.$[panel].source': '',
            'config.panels.$[panel].division': '',
            'config.panels.$[panel].divisionFilter': '',
          },
        },
        arrayFilters: [
          {
            'panel.source': book.source,
            'panel.fileType': FileType.Reading,
            'panel.tabs': { $exists: true },
          },
        ],
      },
    },
    {
      updateMany: {
        filter: { 'config.panels.tabs': { $elemMatch: book } },
        update: {
          $pull: { 'config.panels.$[panel].tabs': book },
          $inc: { tabsRevision: 1 },
        },
        arrayFilters: [{ 'panel.tabs': { $elemMatch: book } }],
      },
    },
  ]);
}
