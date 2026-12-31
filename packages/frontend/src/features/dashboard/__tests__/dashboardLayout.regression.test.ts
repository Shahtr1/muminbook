import { afterEach, expect, it, vi } from 'vitest';
import {
  clearDashboardLayout,
  dashboardLayoutKey,
  defaultLayouts,
  loadDashboardLayout,
  moveDashboardCard,
  restoreDashboardLayout,
  shiftDashboardCard,
  type Layout,
} from '../dashboardLayout';

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

function uniqueCells(layout: Layout, columns: number) {
  const cells = new Set<string>();
  for (const item of layout) {
    expect(item.x).toBeGreaterThanOrEqual(0);
    expect(item.y).toBeGreaterThanOrEqual(0);
    expect(item.x + item.w).toBeLessThanOrEqual(columns);
    for (let y = item.y; y < item.y + item.h; y++) {
      for (let x = item.x; x < item.x + item.w; x++) {
        expect(cells.has(`${x},${y}`), `Occupied cell ${x},${y}`).toBe(false);
        cells.add(`${x},${y}`);
      }
    }
  }
}

it.each([2, 4, 9] as const)(
  'retains every card and resolves collisions at %i columns',
  (columns) => {
    const original = defaultLayouts[columns];
    const moved = moveDashboardCard(original, 'ayah', 0, 0, columns);
    expect(moved.map(({ i }) => i).sort()).toEqual(
      original.map(({ i }) => i).sort()
    );
    expect(moved.find(({ i }) => i === 'ayah')).toMatchObject({ x: 0, y: 0 });
    uniqueCells(moved, columns);
    expect(restoreDashboardLayout(JSON.stringify(moved), columns)).toEqual(
      expect.arrayContaining(moved)
    );
  }
);

it('ignores invalid saved geometry and safely uses defaults if storage cannot be read', () => {
  const invalid = defaultLayouts[4].map((tile) =>
    tile.i === 'ayah' ? { ...tile, x: 1 } : tile
  );
  localStorage.setItem(
    dashboardLayoutKey('reader', 4),
    JSON.stringify(invalid)
  );
  expect(loadDashboardLayout('reader', 4)).toEqual(defaultLayouts[4]);
  expect(restoreDashboardLayout('{unfinished', 4)).toEqual(defaultLayouts[4]);
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('Storage denied');
  });
  expect(loadDashboardLayout('reader', 4)).toEqual(defaultLayouts[4]);
});

it('restores each account and viewport independently and clears only the selected account', () => {
  const moved = moveDashboardCard(defaultLayouts[9], 'ayah', 0, 0, 9);
  localStorage.setItem(dashboardLayoutKey('reader', 9), JSON.stringify(moved));
  localStorage.setItem(dashboardLayoutKey('other', 9), JSON.stringify(moved));
  expect(loadDashboardLayout('reader', 9)).toEqual(
    expect.arrayContaining(moved)
  );
  expect(loadDashboardLayout('reader', 4)).toEqual(defaultLayouts[4]);
  clearDashboardLayout('reader');
  expect(loadDashboardLayout('reader', 9)).toEqual(defaultLayouts[9]);
  expect(loadDashboardLayout('other', 9)).toEqual(
    expect.arrayContaining(moved)
  );
});

it('cannot move beyond the reading order and keeps keyboard moves within the grid', () => {
  const original = defaultLayouts[9];
  expect(shiftDashboardCard(original, 'unknown', 1, 9)).toBe(original);
  expect(shiftDashboardCard(original, 'prayer', -1, 9)).toBe(original);
  expect(shiftDashboardCard(original, 'prayer', 0, 9)).toBe(original);
  const moved = shiftDashboardCard(original, 'prayer', 1, 9);
  expect(moved.find(({ i }) => i === 'prayer')).not.toEqual(original[0]);
  uniqueCells(moved, 9);
});
