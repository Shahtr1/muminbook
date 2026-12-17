import { Types } from 'mongoose';
import { afterEach, expect, it, vi } from 'vitest';
import Direction from '../direction.js';
import FileType from '../fileType.js';
import SuhufModel from '../models/suhuf.model.js';
import { guardWorkspaceTabUpdate } from '../services/suhuf-tab-limit.service.js';

afterEach(() => vi.restoreAllMocks());

const owner = new Types.ObjectId();
const id = new Types.ObjectId().toString();
const panel = (direction: Direction, size: number) => ({
  direction,
  fileType: FileType.User,
  tabs: Array.from({ length: size }, (_, index) => ({ id: String(index) })),
});

it('counts files and books across both panes and rejects the sixth tab', async () => {
  const panels = [panel(Direction.Left, 3), panel(Direction.Right, 2)];
  const lean = vi.fn().mockResolvedValue({ config: { panels } });
  vi.spyOn(SuhufModel, 'findOne').mockReturnValue({
    select: () => ({ lean }),
  } as never);

  await expect(
    guardWorkspaceTabUpdate(id, owner, {
      panels: [panels[0], panel(Direction.Right, 3)],
    })
  ).rejects.toMatchObject({ statusCode: 409 });
  await expect(
    guardWorkspaceTabUpdate(id, owner, {
      panels: [panel(Direction.Left, 2), panel(Direction.Right, 3)],
    })
  ).resolves.toMatchObject({ 'config.panels': { $eq: panels } });
});

it('lets older workspaces close tabs without silently discarding them', async () => {
  const panels = [panel(Direction.Left, 4), panel(Direction.Right, 3)];
  const lean = vi.fn().mockResolvedValue({ config: { panels } });
  vi.spyOn(SuhufModel, 'findOne').mockReturnValue({
    select: () => ({ lean }),
  } as never);

  await expect(
    guardWorkspaceTabUpdate(id, owner, {
      panels: [panels[0], panel(Direction.Right, 2)],
    })
  ).resolves.toMatchObject({ 'config.panels': { $eq: panels } });
});
