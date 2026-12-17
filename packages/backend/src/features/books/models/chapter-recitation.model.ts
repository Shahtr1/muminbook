import { Schema, model } from 'mongoose';

export interface ChapterRecitation {
  _id: string;
  audioUrl: string;
  catalogSyncedAt: Date;
  durationMs?: number;
  providerFileId: number;
  timings: {
    ayah: number;
    startMs: number;
    endMs: number;
    words?: number[][];
  }[];
}

export const ChapterRecitationModel = model<ChapterRecitation>(
  'ChapterRecitation',
  new Schema<ChapterRecitation>(
    {
      _id: { type: String, required: true },
      catalogSyncedAt: { type: Date, required: true },
      audioUrl: { type: String, required: true },
      durationMs: Number,
      providerFileId: { type: Number, required: true },
      timings: [
        {
          _id: false,
          ayah: { type: Number, required: true },
          startMs: { type: Number, required: true },
          endMs: { type: Number, required: true },
          words: { type: [[Number]], default: undefined },
        },
      ],
    },
    { versionKey: false }
  )
);
