import { expect, it, vi } from 'vitest';
import FileType from '../fileType.js';
import SuhufModel from '../models/suhuf.model.js';
import { detachReadingSource } from '../services/workspace.service.js';

vi.mock('../models/suhuf.model', () => ({ default: { updateMany: vi.fn() } }));

it('detaches matching reading panels without affecting user file panels', async () => {
  await detachReadingSource('retired-book');

  expect(SuhufModel.updateMany).toHaveBeenCalledExactlyOnceWith(
    {
      'config.panels': {
        $elemMatch: { source: 'retired-book', fileType: FileType.Reading },
      },
    },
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
        { 'panel.source': 'retired-book', 'panel.fileType': FileType.Reading },
      ],
    }
  );
});
