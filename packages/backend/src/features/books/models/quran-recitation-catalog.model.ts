import type { QuranRecordingSet } from '@muminbook/core';
import { model, Schema } from 'mongoose';

const recordingSet = new Schema<QuranRecordingSet>(
  { id: String, name: String, style: String, qiraat: String, beta: Boolean },
  { _id: false }
);

interface RecitationCatalog {
  _id: string;
  sets?: QuranRecordingSet[];
  checked?: QuranRecordingSet[];
  checkedAt?: Date;
  syncedAt?: Date;
}

export const QuranRecitationCatalogModel = model(
  'QuranRecitationCatalog',
  new Schema<RecitationCatalog>({
    _id: String,
    sets: { type: [recordingSet], default: undefined },
    checked: { type: [recordingSet], default: undefined },
    checkedAt: Date,
    syncedAt: Date,
  })
);
