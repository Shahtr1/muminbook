import mongoose, { Schema } from 'mongoose';
import type {
  HadithCollection,
  HadithEntry,
  HadithTopic,
} from '@muminbook/core';

interface HadithRecord extends HadithEntry {
  generation: string;
  searchText: string;
}

const recordSchema = new Schema<HadithRecord>({
  generation: { type: String, required: true },
  id: { type: Number, required: true },
  ar: { type: Schema.Types.Mixed, required: true },
  en: Schema.Types.Mixed,
  englishStatus: { type: String, required: true },
  grade: { type: String, required: true },
  topics: [Number],
  reference: String,
  collections: { type: [Schema.Types.Mixed], required: true },
  editions: { type: Schema.Types.Mixed, required: true },
  searchText: { type: String, required: true },
});
recordSchema.index({ generation: 1, id: 1 }, { unique: true });
recordSchema.index({ generation: 1, 'collections.source': 1, id: 1 });
recordSchema.index({ generation: 1, 'collections.source': 1, grade: 1, id: 1 });

interface HadithLibraryState {
  _id: string;
  generation: string;
  downloads: {
    ar: { url: string; etag?: string };
    en: { url: string; etag?: string };
  };
  previousGeneration?: string;
  topics: HadithTopic[];
  collections: HadithCollection[];
  previews?: Partial<Record<HadithCollection, string>>;
}

export const HADITH_LIBRARY_ID = 'hadeethenc';
export const HadithRecordModel = mongoose.model(
  'SuhufHadithRecord',
  recordSchema
);
export const HadithLibraryStateModel = mongoose.model(
  'SuhufHadithLibraryState',
  new Schema<HadithLibraryState>({
    _id: String,
    generation: { type: String, required: true },
    previousGeneration: String,
    downloads: { type: Schema.Types.Mixed, required: true },
    topics: { type: [Schema.Types.Mixed], required: true },
    collections: { type: [String], required: true },
    previews: Schema.Types.Mixed,
  })
);
