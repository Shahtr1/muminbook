import { z } from 'zod';
import FileType from '../fileType.js';
import Direction from '../direction.js';
import SuhufSidebar from '../suhufSidebar.js';
import {
  QURAN_AYAH_COUNT,
  READING_TEXT_SCALE,
  QuranDivisionType,
  hadithSortOrders,
} from '@muminbook/core';

export const readingLayoutSchema = z.object({
  direction: z.nativeEnum(Direction),
  sidebar: z.nativeEnum(SuhufSidebar),
  sidebarOpen: z.boolean().optional(),
  sidebarWidth: z.number().int().min(80).max(400).optional(),
});

export const divisionSchema = z.object({
  divisionType: z.nativeEnum(QuranDivisionType),
  divisionNumber: z.number().min(1),
});

export const layoutSchema = z.object({
  layout: z.object({
    connectionTabs: z
      .array(
        z.discriminatedUnion('kind', [
          z.object({
            kind: z.literal('book'),
            source: z.string().min(1).max(256),
            name: z.string().min(1).max(512),
          }),
          z.object({
            kind: z.literal('file'),
            source: z.string().regex(/^[a-f0-9]{24}$/),
            name: z.string().min(1).max(512),
          }),
        ])
      )
      .max(5)
      .refine(
        (tabs) =>
          new Set(tabs.map((tab) => `${tab.kind}:${tab.source}`)).size ===
          tabs.length
      )
      .optional(),
    followRecitation: z.boolean().optional(),
    leftTab: z.string().optional(),
    isLeftTabOpen: z.boolean().optional(),
    bottomTab: z.string().optional(),
    isBottomTabOpen: z.boolean().optional(),
    isSplit: z.boolean().optional(),
    splitRatio: z.array(z.number().min(0).max(100)).length(2).optional(),
    mobileSplitRatio: z.array(z.number().min(0).max(100)).length(2).optional(),
    sidebarWidth: z.number().int().min(96).max(480).optional(),
    bottomPanelSize: z.number().min(15).max(65).optional(),
    fileTabs: z
      .array(
        z.object({
          id: z.string().min(1).max(128),
          name: z.string().min(1).max(512),
        })
      )
      .max(50)
      .optional(),
    activeFileTab: z.string().min(1).max(128).nullable().optional(),
    reading: z.array(readingLayoutSchema).optional(),
  }),
});

const panelSchema = z.object({
  source: z.string().min(1).optional(),
  fileType: z.nativeEnum(FileType),
  scrollPosition: z.number().min(0).optional(),
  active: z.boolean(),
  direction: z.nativeEnum(Direction),
  division: divisionSchema.optional(),
  divisionFilter: z.nativeEnum(QuranDivisionType).optional(),
  tabs: z
    .array(
      z
        .object({
          id: z.string().min(1).max(512),
          fileType: z.enum([FileType.Reading, FileType.User]),
          source: z.string().min(1).max(256).optional(),
          name: z.string().min(1).max(512).optional(),
          scrollPosition: z.number().min(0).optional(),
          division: divisionSchema.optional(),
          divisionFilter: z.nativeEnum(QuranDivisionType).optional(),
        })
        .refine(
          (tab) => tab.fileType !== FileType.Reading || Boolean(tab.source)
        )
    )
    .max(50)
    .refine((tabs) => new Set(tabs.map(({ id }) => id)).size === tabs.length)
    .optional(),
  activeTabId: z.string().min(1).max(512).nullable().optional(),
});

export const connectionTargetSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('book'),
    uuid: z.number().int().positive(),
  }),
  z.object({
    kind: z.literal('file'),
    blockId: z.uuid().optional(),
    offset: z.number().int().min(0).max(80_000).optional(),
  }),
]);

const positionSchema = z.object({
  id: z.string().min(1).max(128),
  uuid: z.number().int().positive().optional(),
  word: z.number().int().nonnegative().max(10_000_000).optional(),
  offset: z.number().nonnegative().max(10_000_000),
});

const historyEntrySchema = z.object({
  source: layoutSchema.shape.layout.shape.connectionTabs.unwrap().element,
  position: positionSchema,
  matches: z.array(positionSchema).max(200).optional(),
  visitedAt: z.iso.datetime().optional(),
});

const connectionHistorySchema = z
  .object({
    entries: z.array(historyEntrySchema).max(50),
    cursor: z.number().int().min(0).max(49),
  })
  .refine(({ entries, cursor }) => entries.length > cursor);

export const suhufConfigSchema = z.object({
  tabsRevision: z.number().int().min(0).optional(),
  recitationAyah: z.number().int().min(1).max(QURAN_AYAH_COUNT).optional(),
  panels: z
    .array(panelSchema)
    .max(2)
    .refine(
      (panels) =>
        new Set(panels.map(({ direction }) => direction)).size === panels.length
    )
    .optional(),
  layout: layoutSchema.shape.layout.optional(),
  fileTreeFolders: z
    .record(z.string().regex(/^[a-f0-9]{24}$/), z.boolean())
    .refine((folders) => Object.keys(folders).length <= 100)
    .optional(),
  readingFiles: z
    .record(
      z.string().regex(/^[a-f0-9]{2,1024}$/),
      z.object({
        textScale: z
          .number()
          .int()
          .min(READING_TEXT_SCALE.min)
          .max(READING_TEXT_SCALE.max)
          .optional(),
        footnotesOpen: z.boolean().optional(),
        sidebar: z.nativeEnum(SuhufSidebar).optional(),
        sidebarOpen: z.boolean().optional(),
        division: divisionSchema.optional(),
        divisionFilter: z.nativeEnum(QuranDivisionType).optional(),
        hadith: z
          .object({
            language: z.enum(['en', 'ar']).optional(),
            sidebar: z
              .enum(['list', 'topics', 'comments', 'highlights', 'bookmarks'])
              .nullable()
              .optional(),
            search: z.string().max(120).optional(),
            grade: z
              .enum(['all', 'sahih', 'hasan', 'daif', 'other'])
              .optional(),
            order: z.enum(hadithSortOrders).optional(),
            sections: z
              .object({
                explanation: z.boolean().optional(),
                benefits: z.boolean().optional(),
                references: z.boolean().optional(),
              })
              .optional(),
          })
          .optional(),
      })
    )
    .refine((files) => Object.keys(files).length <= 100)
    .optional(),
  positions: z
    .record(
      z.string().regex(/^[a-f0-9]{2,1024}$/),
      z.object({
        id: z.string().min(1).max(128),
        uuid: z.number().int().positive().optional(),
        word: z.number().int().nonnegative().max(10_000_000).optional(),
        offset: z.number().nonnegative().max(10_000_000),
      })
    )
    .refine((positions) => Object.keys(positions).length <= 10)
    .optional(),
  connectionTargets: z
    .record(z.string().regex(/^[a-f0-9]{2,1024}$/), connectionTargetSchema)
    .refine((targets) => Object.keys(targets).length <= 5)
    .optional(),
  connectionHistory: connectionHistorySchema.optional(),
});
