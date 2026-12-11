import type { PrimaryId } from '@muminbook/server/constants/ids';
import FileType from '../fileType.js';
import SuhufModel from '../models/suhuf.model.js';

export function deleteSuhuf(id: PrimaryId, userId: PrimaryId) {
  return SuhufModel.deleteOne({ _id: id, userId }).exec();
}

export async function detachReadingSource(source: string): Promise<void> {
  await SuhufModel.updateMany(
    { 'config.panels': { $elemMatch: { source, fileType: FileType.Reading } } },
    {
      $set: { 'config.panels.$[panel].fileType': FileType.None },
      $unset: {
        'config.panels.$[panel].source': '',
        'config.panels.$[panel].division': '',
        'config.panels.$[panel].scrollPosition': '',
      },
    },
    {
      arrayFilters: [
        { 'panel.source': source, 'panel.fileType': FileType.Reading },
      ],
    }
  );
}
