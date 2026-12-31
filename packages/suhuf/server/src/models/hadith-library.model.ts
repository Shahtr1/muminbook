import mongoose, { Schema, type Model } from 'mongoose';
import {
  hadithCollectionIds,
  type HadithCollection,
  type HadithEntry,
  type HadithTopic,
} from '@muminbook/core';

interface HadithRecord extends HadithEntry {
  generation: string;
  searchText: string;
}

const collectionSchema = new Schema<HadithEntry['collections'][number]>(
  {
    source: { type: String, enum: hadithCollectionIds, required: true },
    number: String,
  },
  { _id: false }
);

const topicSchema = new Schema<HadithTopic>(
  {
    id: { type: Number, required: true },
    parentId: { type: Number, default: null },
    ar: { type: String, required: true },
    en: String,
  },
  { _id: false, id: false }
);

const recordSchema = new Schema<HadithRecord>({
  generation: { type: String, required: true },
  id: { type: Number, required: true },
  ar: { type: Schema.Types.Mixed, required: true },
  en: Schema.Types.Mixed,
  englishStatus: { type: String, required: true },
  grade: { type: String, required: true },
  topics: [Number],
  reference: String,
  collections: { type: [collectionSchema], required: true },
  editions: { type: Schema.Types.Mixed, required: true },
  searchText: { type: String, required: true },
});
recordSchema.index({ generation: 1, id: 1 }, { unique: true });
recordSchema.index({ generation: 1, 'collections.source': 1, id: 1 });
recordSchema.index({ generation: 1, 'collections.source': 1, grade: 1, id: 1 });

export interface HadithLibraryState {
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
export const HadithRecordModel: Model<HadithRecord> = mongoose.model(
  'SuhufHadithRecord',
  recordSchema
);
export const HadithLibraryStateModel: Model<HadithLibraryState> =
  mongoose.model(
    'SuhufHadithLibraryState',
    new Schema<HadithLibraryState>({
      _id: String,
      generation: { type: String, required: true },
      previousGeneration: String,
      downloads: { type: Schema.Types.Mixed, required: true },
      topics: { type: [topicSchema], required: true },
      collections: { type: [String], required: true },
      previews: Schema.Types.Mixed,
    })
  );
