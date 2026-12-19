import { detachReadingSource } from '@muminbook/suhuf-server';
import { beforeEach, expect, it, vi } from 'vitest';
import BookModel from '../../models/book.model.js';
import initBooks from '../initBooks.js';
import { booksCatalog } from '../booksCatalog.js';

vi.mock('@muminbook/suhuf-server', () => ({ detachReadingSource: vi.fn() }));
vi.mock('../../models/book.model', () => ({
  default: {
    distinct: vi.fn(),
    deleteMany: vi.fn(),
    countDocuments: vi.fn(),
    insertMany: vi.fn(),
    bulkWrite: vi.fn(),
  },
}));
vi.mock('../../../../utils/log', () => ({
  log: { success: vi.fn(), info: vi.fn(), error: vi.fn() },
}));

beforeEach(() => vi.resetAllMocks());

it('detaches retired catalog entries before removing them', async () => {
  const retired = 'retired-book';
  vi.mocked(BookModel.distinct).mockResolvedValue([retired]);
  vi.mocked(BookModel.countDocuments).mockResolvedValue(booksCatalog.length);
  await initBooks();

  expect(detachReadingSource).toHaveBeenCalledExactlyOnceWith(retired);
  expect(
    vi.mocked(detachReadingSource).mock.invocationCallOrder[0]
  ).toBeLessThan(vi.mocked(BookModel.deleteMany).mock.invocationCallOrder[0]);
  expect(BookModel.distinct).toHaveBeenCalledExactlyOnceWith('uuid', {
    uuid: { $nin: booksCatalog.map(({ uuid }) => uuid) },
  });
  expect(BookModel.deleteMany).toHaveBeenCalledExactlyOnceWith({
    uuid: { $in: [retired] },
  });
  expect(BookModel.insertMany).not.toHaveBeenCalled();
});

it('seeds the current entries without a deletion for a new database', async () => {
  vi.mocked(BookModel.distinct).mockResolvedValue([]);
  vi.mocked(BookModel.countDocuments).mockResolvedValue(0);

  await initBooks();

  expect(BookModel.insertMany).toHaveBeenCalledExactlyOnceWith(
    booksCatalog.map((entry, index) => ({ ...entry, order: index + 1 }))
  );
  expect(detachReadingSource).not.toHaveBeenCalled();
  expect(BookModel.deleteMany).not.toHaveBeenCalled();
});

it('updates editorial descriptions and covers for existing catalog books', async () => {
  vi.mocked(BookModel.distinct).mockResolvedValue([]);
  vi.mocked(BookModel.countDocuments).mockResolvedValue(booksCatalog.length);
  await initBooks();

  const operations = vi.mocked(BookModel.bulkWrite).mock.calls[0][0];
  for (const book of booksCatalog) {
    expect(book.description.trim()).not.toBe('');
    expect(operations).toContainEqual({
      updateOne: expect.objectContaining({
        filter: { uuid: book.uuid },
        update: expect.objectContaining({
          $set: expect.objectContaining({
            image: book.image,
            description: book.description,
            descriptionOrigin: 'editorial',
            ...('sourceMetadata' in book && {
              sourceMetadata: book.sourceMetadata,
            }),
          }),
        }),
      }),
    });
  }
});
