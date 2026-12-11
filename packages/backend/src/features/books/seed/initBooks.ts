import { detachReadingSource } from '@muminbook/suhuf-server';
import BookModel from '../models/book.model.js';
import { booksCatalog } from './booksCatalog.js';
import { log } from '../../../utils/log.js';

const initBooks = async () => {
  try {
    const catalogSources = booksCatalog.map(({ uuid }) => uuid);
    const retiredSources = await BookModel.distinct('uuid', {
      uuid: { $nin: catalogSources },
    });
    if (retiredSources.length) {
      await Promise.all(
        retiredSources.map((source) => detachReadingSource(source))
      );
      await BookModel.deleteMany({ uuid: { $in: retiredSources } });
    }

    const existing = await BookModel.countDocuments();
    if (existing === 0) {
      await BookModel.insertMany(
        booksCatalog.map((item, index) => ({
          ...item,
          order: index + 1,
        }))
      );
      log.success('Books initialized successfully.');
    } else {
      await BookModel.bulkWrite(
        booksCatalog.map(({ uuid, image, coverColor }) => ({
          updateOne: {
            filter: { uuid, image, coverColor: { $ne: coverColor } },
            update: { $set: { coverColor } },
            timestamps: false,
          },
        }))
      );
      log.info(`Books already initialized (${existing} entries found).`);
    }
  } catch (error) {
    log.error('Error initializing books:', error);
    process.exit(1);
  }
};

export default initBooks;
