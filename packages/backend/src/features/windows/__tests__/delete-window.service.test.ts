import { Types } from 'mongoose';
import { beforeEach, expect, it, vi } from 'vitest';
import WindowModel from '../models/window.model.js';
import { deleteWindow } from '../services/delete-window.service.js';

vi.mock('../models/window.model.js', () => ({
  default: { findOne: vi.fn(), deleteOne: vi.fn() },
}));

const userId = new Types.ObjectId();
const windowId = new Types.ObjectId();
const contentId = new Types.ObjectId();

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(WindowModel.findOne).mockResolvedValue({
    _id: windowId,
    type: 'ExampleApp',
    typeId: contentId,
  } as InstanceType<typeof WindowModel>);
});

it('calls the registered app to delete its content before removing the window', async () => {
  const deleteContent = vi.fn();
  const otherApp = vi.fn();

  await deleteWindow(
    windowId.toString(),
    userId,
    new Map([
      ['ExampleApp', deleteContent],
      ['OtherApp', otherApp],
    ])
  );

  expect(WindowModel.findOne).toHaveBeenCalledWith({
    _id: windowId.toString(),
    userId,
  });
  expect(deleteContent).toHaveBeenCalledWith(contentId, userId);
  expect(otherApp).not.toHaveBeenCalled();
  expect(deleteContent).toHaveBeenCalledBefore(
    vi.mocked(WindowModel.deleteOne)
  );
  expect(WindowModel.deleteOne).toHaveBeenCalledWith({ _id: windowId });
});

it('keeps the window if its app cannot delete the content', async () => {
  const deleteContent = vi.fn().mockRejectedValue(new Error('Database error'));

  await expect(
    deleteWindow(
      windowId.toString(),
      userId,
      new Map([['ExampleApp', deleteContent]])
    )
  ).rejects.toThrow('Database error');

  expect(WindowModel.deleteOne).not.toHaveBeenCalled();
});
