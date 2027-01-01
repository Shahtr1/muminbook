import { maxWindowTabs } from '@muminbook/core';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { ensureGuidedStudy, WindowType } from '@muminbook/suhuf-server';
import { provisionStudyResources } from '@muminbook/explorer-server';
import {
  resolveBookCitation,
  verifyBookCitation,
} from '../../features/books/services/book-citation.service.js';
import WindowModel from '../../features/windows/models/window.model.js';
import { getSadaWindow } from '../../features/windows/services/sada-window.service.js';
import { withWindowOpening } from '../../features/windows/services/window-limit.service.js';

export async function provisionGuidedStudy(userId: PrimaryId) {
  await withWindowOpening(userId, async () => {
    const hasCapacity = async () => {
      const [count, sada] = await Promise.all([
        WindowModel.countDocuments({ userId: { $eq: userId } }),
        getSadaWindow(userId),
      ]);
      return count + Number(sada.open) < maxWindowTabs;
    };
    await ensureGuidedStudy(userId, {
      resolvePassage: resolveBookCitation,
      provisionFiles: (owner, folder, name, files) =>
        provisionStudyResources(owner, folder, name, files, verifyBookCitation),
      hasCapacity,
      hasWindow: async (window) =>
        Boolean(
          await WindowModel.exists({
            _id: { $eq: window },
            userId: { $eq: userId },
          })
        ),
      async openWindow(workspace, window) {
        if (
          await WindowModel.exists({
            _id: { $eq: window },
            userId: { $eq: userId },
          })
        )
          return true;
        if (!(await hasCapacity())) return false;
        await WindowModel.updateOne(
          { _id: { $eq: window }, userId: { $eq: userId } },
          {
            $setOnInsert: {
              type: WindowType.Suhuf,
              typeId: workspace,
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          },
          { upsert: true, timestamps: false }
        );
        return true;
      },
    });
  });
}
