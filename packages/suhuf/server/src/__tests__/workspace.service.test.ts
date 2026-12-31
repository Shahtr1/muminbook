import { expect, it, vi } from 'vitest';
import FileType from '../fileType.js';
import SuhufModel from '../models/suhuf.model.js';
import { detachReadingSource } from '../services/workspace.service.js';

vi.mock('../models/suhuf.model', () => ({ default: { bulkWrite: vi.fn() } }));

it('detaches retired books from active panes and all pane tabs in one bulk write', async () => {
  await detachReadingSource('retired-book');
  const book = { source: { $eq: 'retired-book' }, fileType: FileType.Reading };
  expect(SuhufModel.bulkWrite).toHaveBeenCalledExactlyOnceWith([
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
});
