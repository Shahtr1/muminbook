import { Types } from 'mongoose';
import { expect, it, vi } from 'vitest';
import { renameSuhuf } from '../services/rename-suhuf.service.js';
import SuhufModel from '../models/suhuf.model.js';

it('uses literal equality for the Suhuf ID and title in owner-scoped queries', async () => {
  const userId = new Types.ObjectId();
  const suhuf = new SuhufModel({ userId });
  const suhufId = String(suhuf._id);
  const newTitle = 'Study notes';
  const save = vi.spyOn(suhuf, 'save').mockResolvedValue(suhuf);
  const findOne = vi
    .spyOn(SuhufModel, 'findOne')
    .mockResolvedValueOnce(suhuf)
    .mockResolvedValueOnce(null);

  try {
    await expect(renameSuhuf(suhufId, userId, newTitle)).resolves.toEqual({
      message: 'Renamed successfully',
    });

    expect(findOne).toHaveBeenNthCalledWith(1, {
      _id: { $eq: suhufId },
      userId,
    });
    expect(findOne).toHaveBeenNthCalledWith(2, {
      title: { $eq: newTitle },
      userId,
    });
    expect(suhuf.title).toBe(newTitle);
    expect(save).toHaveBeenCalledOnce();
  } finally {
    findOne.mockRestore();
  }
});
