import catchErrors from '@muminbook/server/utils/catchErrors';
import { OK } from '@muminbook/server/constants/http';
import ReadingModel from './models/reading.model.js';
import { getReading } from './get-reading.service.js';
import { readingSchema } from './reading.schema.js';
import { getQuranStructureCounts } from './get-reading-structure.service.js';

export const getAllReadingsHandler = catchErrors(async (req, res) => {
  const readings = await ReadingModel.find().sort({ order: 1 });
  return res.status(OK).json(readings);
});

export const getReadingHandler = catchErrors(async (req, res) => {
  const source = req.params.source as string;

  const query = readingSchema.parse(req.query);

  const result = await getReading(source, query);

  return res.status(OK).json(result);
});

export const getQuranStructureHandler = catchErrors(async (_req, res) => {
  const counts = await getQuranStructureCounts();
  return res.status(OK).json(counts);
});
