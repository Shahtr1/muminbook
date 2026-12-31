import appAssert from '@muminbook/server/utils/appAssert';
import { NOT_FOUND } from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { completeSuhufOpening, WindowType } from '@muminbook/suhuf-server';
import WindowModel from '../../features/windows/models/window.model.js';
import { getSadaWindow } from '../../features/windows/services/sada-window.service.js';
import {
  assertWindowSlot,
  withWindowOpening,
} from '../../features/windows/services/window-limit.service.js';

export async function createSuhufWindow({
  userId,
  suhufId,
}: {
  userId: PrimaryId;
  suhufId: PrimaryId;
}) {
  return withWindowOpening(userId, async () => {
    await assertWindowSlot(userId, Number((await getSadaWindow(userId)).open));
    const window = await WindowModel.create({
      userId,
      type: WindowType.Suhuf,
      typeId: suhufId,
    });
    if (
      !(await completeSuhufOpening(userId, suhufId).catch(
        async (error: unknown) => {
          await WindowModel.deleteOne({
            _id: { $eq: window._id },
            userId: { $eq: userId },
          });
          throw error;
        }
      ))
    ) {
      await WindowModel.deleteOne({
        _id: { $eq: window._id },
        userId: { $eq: userId },
      });
      appAssert(
        false,
        NOT_FOUND,
        'The Suhuf was closed while opening. Try again.'
      );
    }
    return window._id;
  });
}

export async function hasSuhufWindow(userId: PrimaryId, suhufId: PrimaryId) {
  return Boolean(
    await WindowModel.exists({
      userId: { $eq: userId },
      typeId: { $eq: suhufId },
      type: WindowType.Suhuf,
    })
  );
}
