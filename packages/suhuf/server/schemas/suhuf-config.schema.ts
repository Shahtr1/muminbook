import { z } from 'zod';
import FileType from '../fileType.js';
import Direction from '../direction.js';
import SuhufSidebar from '../suhufSidebar.js';
import { QuranDivisionType } from '@muminbook/core';

export const readingLayoutSchema = z.object({
  direction: z.nativeEnum(Direction),
  sidebar: z.nativeEnum(SuhufSidebar),
  sidebarOpen: z.boolean().optional(),
});

export const divisionSchema = z.object({
  divisionType: z.nativeEnum(QuranDivisionType),
  divisionNumber: z.number().min(1),
});

export const layoutSchema = z.object({
  layout: z.object({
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
});

export const suhufConfigSchema = z.object({
  panels: z.array(panelSchema).optional(),
  layout: layoutSchema.shape.layout.optional(),
  positions: z
    .record(
      z.string().regex(/^[a-f0-9]{2,1024}$/),
      z.object({
        id: z.string().min(1).max(128),
        word: z.number().int().nonnegative().max(10_000_000).optional(),
        offset: z.number().nonnegative().max(10_000_000),
      })
    )
    .refine((positions) => Object.keys(positions).length <= 10)
    .optional(),
});
