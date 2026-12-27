import { model, Schema } from 'mongoose';

const passage = new Schema(
  {
    surah: { type: Number, required: true },
    firstAyah: { type: Number, required: true },
    lastAyah: { type: Number, required: true },
  },
  { _id: false }
);

export const QuranDashboardModel = model(
  'QuranDashboard',
  new Schema({
    _id: { type: String, required: true },
    ayat: { type: [passage], required: true },
    duas: { type: [passage], required: true },
    duaSources: { type: [String], required: true },
  })
);

export const quranDashboardCatalog = 'daily-passages';
