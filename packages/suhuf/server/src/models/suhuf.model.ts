import mongoose from 'mongoose';
import { PrimaryId } from '@muminbook/server/constants/ids';
import FileType from '../fileType.js';
import Direction from '../direction.js';
import type { QuranDivisionType } from '@muminbook/core';
import type {
  connectionTargetSchema,
  divisionSchema,
} from '../schemas/suhuf-config.schema.js';
import type { quranReadingPreferencesSchema } from '../schemas/quran-reading-preferences.schema.js';
import type { z } from 'zod';

export interface SuhufDocument extends mongoose.Document {
  _id: PrimaryId;
  userId: PrimaryId;
  title: string;
  fileIds: string[];
  studyFileIds?: string[];
  readingPreferences?: z.infer<typeof quranReadingPreferencesSchema>;
  opening?: boolean;
  tabsRevision: number;
  config: {
    recitationAyah?: number;
    fileTreeFolders?: Record<string, boolean>;
    panels: {
      source?: string;
      fileType: FileType;
      active: boolean;
      direction: Direction;
      division?: z.infer<typeof divisionSchema>;
      divisionFilter?: QuranDivisionType;
      activeTabId?: string | null;
      tabs?: {
        id: string;
        source?: string;
        name?: string;
        fileType: FileType.Reading | FileType.User;
        division?: z.infer<typeof divisionSchema>;
        divisionFilter?: QuranDivisionType;
      }[];
    }[];
    positions?: Record<
      string,
      { id: string; uuid?: number; word?: number; offset: number }
    >;
    connectionTargets?: Record<string, z.infer<typeof connectionTargetSchema>>;
    connectionHistory?: {
      entries: {
        source: { kind: 'book' | 'file'; source: string; name: string };
        position: { id: string; uuid?: number; word?: number; offset: number };
        matches?: {
          id: string;
          uuid?: number;
          word?: number;
          offset: number;
        }[];
        visitedAt?: string;
      }[];
      cursor: number;
    };
    readingFiles?: Record<
      string,
      {
        textScale?: number;
        footnotesOpen?: boolean;
        sidebar?: 'list' | 'comments' | 'highlights' | 'bookmarks';
        sidebarOpen?: boolean;
        division?: { divisionType: QuranDivisionType; divisionNumber: number };
        divisionFilter?: QuranDivisionType;
      }
    >;
    layout?: {
      connectionTabs?: {
        kind: 'book' | 'file';
        source: string;
        name: string;
      }[];
      followRecitation?: boolean;
      leftTab?: string;
      isLeftTabOpen: boolean;
      bottomTab?: string;
      isBottomTabOpen: boolean;
      isSplit?: boolean;
      splitRatio: number[];
      mobileSplitRatio?: number[];
      sidebarWidth?: number;
      bottomPanelSize?: number;
    };
  };
  createdAt: Date;
  updatedAt: Date;
}

const suhufSchema = new mongoose.Schema<SuhufDocument>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: 'Untitled Suhuf',
    },
    fileIds: { type: [String], default: [] },
    studyFileIds: { type: [String], default: undefined },
    readingPreferences: { type: Object },
    opening: Boolean,
    tabsRevision: { type: Number, default: 0 },
    config: {
      type: Object,
      default: {
        panels: [
          {
            fileType: FileType.None,
            active: true,
            direction: Direction.Left,
          },
          {
            fileType: FileType.None,
            active: false,
            direction: Direction.Right,
          },
        ],
      },
    },
  },
  { timestamps: true }
);

suhufSchema.index(
  { userId: 1, fileIds: 1 },
  { unique: true, partialFilterExpression: { 'fileIds.0': { $exists: true } } }
);

const SuhufModel = mongoose.model<SuhufDocument>('Suhuf', suhufSchema, 'Suhuf');

export default SuhufModel;
