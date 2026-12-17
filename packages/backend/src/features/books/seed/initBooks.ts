import { detachReadingSource } from '@muminbook/suhuf-server';
import BookModel from '../models/book.model.js';
import { booksCatalog } from './booksCatalog.js';
import { log } from '../../../utils/log.js';

async function removeRetiredBooks() {
  const catalogSources = booksCatalog.map(({ uuid }) => uuid);
  // A book is retired if its UUID is still in the database but absent from the current catalog.
  const retiredSources = await BookModel.distinct('uuid', {
    uuid: { $nin: catalogSources },
  });
  if (!retiredSources.length) return;

  // Clear saved Suhuf reading references before deleting the books they point to.
  await Promise.all(
    retiredSources.map((source) => detachReadingSource(source))
  );
  await BookModel.deleteMany({ uuid: { $in: retiredSources } });
}

const initBooks = async () => {
  try {
    await removeRetiredBooks();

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
        booksCatalog.map(
          ({ uuid, image, coverColor, description, pageText, ...book }) => ({
            updateOne: {
              filter: { uuid },
              update: {
                $set: {
                  coverColor,
                  ...(uuid === 'sahih' && { description, pageText }),
                },
                $setOnInsert: {
                  ...book,
                  uuid,
                  image,
                  ...(uuid !== 'sahih' && { description, pageText }),
                },
              },
              upsert: true,
              timestamps: false,
            },
          })
        )
      );
      log.info(`Books already initialized (${existing} entries found).`);
    }
  } catch (error) {
    log.error('Error initializing books:', error);
    process.exit(1);
  }
};

export default initBooks;
