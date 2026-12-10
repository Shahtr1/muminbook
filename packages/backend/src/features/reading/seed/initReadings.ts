import FileType from '../../suhuf/fileType.js';
import SuhufModel from '../../suhuf/suhuf.model.js';
import ReadingModel from '../models/reading.model.js';
import { readingsApi } from './readingsApi.js';
import { log } from '../../../utils/log.js';

const initReadings = async () => {
  try {
    const retiredSource = 'sealed-nectar';
    if (await ReadingModel.exists({ uuid: retiredSource })) {
      await SuhufModel.updateMany(
        { 'config.panels.source': retiredSource },
        {
          $set: { 'config.panels.$[panel].fileType': FileType.None },
          $unset: {
            'config.panels.$[panel].source': '',
            'config.panels.$[panel].division': '',
            'config.panels.$[panel].scrollPosition': '',
          },
        },
        { arrayFilters: [{ 'panel.source': retiredSource }] }
      );
      await ReadingModel.deleteMany({ uuid: retiredSource });
    }

    const existing = await ReadingModel.countDocuments();
    if (existing === 0) {
      await ReadingModel.insertMany(
        readingsApi.map((item, index) => ({
          ...item,
          order: index + 1,
        }))
      );
      log.success('Readings initialized successfully.');
    } else {
      await ReadingModel.bulkWrite(
        readingsApi.map(({ uuid, image, coverColor }) => ({
          updateOne: {
            filter: { uuid, image, coverColor: { $ne: coverColor } },
            update: { $set: { coverColor } },
            timestamps: false,
          },
        }))
      );
      log.info(`Readings already initialized (${existing} entries found).`);
    }
  } catch (error) {
    log.error('Error initializing Readings :', error);
    process.exit(1);
  }
};

export default initReadings;
