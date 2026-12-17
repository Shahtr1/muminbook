import mongoose, { Schema } from 'mongoose';

export interface SyncedQuranWord {
  position: number;
  text: string;
  char_type_name: 'word' | 'end';
}

export interface SyncedQuranAyah {
  uuid: number;
  sno: number;
  surahId: number;
  juzId: number;
  manzil: number;
  ruku: number;
  hizbQuarter: number;
  surahStart: boolean;
  sajda: number | null;
  ayah: string;
  words: SyncedQuranWord[];
}

interface StoredQuranAyah extends SyncedQuranAyah {
  generation: string;
  expiresAt?: Date;
}

const wordSchema = new Schema<SyncedQuranWord>(
  {
    position: { type: Number, required: true },
    text: { type: String, required: true },
    char_type_name: { type: String, enum: ['word', 'end'], required: true },
  },
  { _id: false }
);

const ayahSchema = new Schema<StoredQuranAyah>({
  generation: { type: String, required: true },
  uuid: { type: Number, required: true },
  sno: { type: Number, required: true },
  surahId: { type: Number, required: true },
  juzId: { type: Number, required: true },
  manzil: { type: Number, required: true },
  ruku: { type: Number, required: true },
  hizbQuarter: { type: Number, required: true },
  surahStart: { type: Boolean, required: true },
  sajda: { type: Number, default: null },
  ayah: { type: String, required: true },
  words: { type: [wordSchema], required: true },
  expiresAt: Date,
});
ayahSchema.index({ generation: 1, uuid: 1 }, { unique: true });
ayahSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const SyncedQuranAyahModel = mongoose.model<StoredQuranAyah>(
  'SyncedQuranAyah',
  ayahSchema,
  'quran_synced_ayat'
);

interface QuranSyncState {
  _id: string;
  generation?: string;
  revision: string;
  syncToken: string;
  syncedAt: Date;
  translation?: SyncedTranslationMetadata;
}

const stateSchema = new Schema<QuranSyncState>({
  _id: { type: String, required: true },
  generation: String,
  revision: { type: String, required: true },
  syncToken: { type: String, required: true },
  syncedAt: { type: Date, required: true },
  translation: new Schema<SyncedTranslationMetadata>(
    {
      label: { type: String, required: true },
      author: { type: String, required: true },
    },
    { _id: false }
  ),
});

export const QURAN_SYNC_STATE_ID = 'quran-foundation';
export const SAHIH_SYNC_STATE_ID = 'quran-foundation:sahih';

export interface SyncedTranslationMetadata {
  label: string;
  author: string;
}
export const QuranSyncStateModel = mongoose.model<QuranSyncState>(
  'QuranSyncState',
  stateSchema,
  'quran_sync_state'
);

const quranSyncResults = [
  'verified',
  'withdrawal-ready',
  'check-failed',
  'updated',
  'current',
  'withdrawn',
  'failed',
] as const;

export type QuranSyncOperation = 'check' | 'sync';
export type QuranSyncResult = (typeof quranSyncResults)[number];

interface QuranSyncRun {
  _id: string;
  runId: string;
  startedAt: Date;
  runningUntil?: Date;
  operation?: QuranSyncOperation;
  result?: QuranSyncResult;
  verification?: { ayat: number };
}

const runSchema = new Schema<QuranSyncRun>({
  _id: { type: String, required: true },
  runId: { type: String, required: true },
  startedAt: { type: Date, required: true },
  runningUntil: Date,
  operation: { type: String, enum: ['check', 'sync'] },
  result: { type: String, enum: quranSyncResults },
  verification: {
    type: new Schema({ ayat: Number }, { _id: false }),
  },
});

export const QuranSyncRunModel = mongoose.model<QuranSyncRun>(
  'QuranSyncRun',
  runSchema,
  'quran_sync_run'
);
