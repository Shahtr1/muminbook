import { expect, it } from 'vitest';
import {
  defaultLayouts,
  desktopColumns,
  packDashboardLayout,
  removeEmptyDashboardTracks,
  restoreDashboardLayout,
  settleDashboardLayout,
  wideRows,
} from '../dashboardLayout';

it('gives the dragged tile the occupied slot and finds a new slot for the other tile', () => {
  const tiles = [
    { i: 'prayer', x: 0, y: 0, w: 2, h: 2 },
    { i: 'files', x: 2, y: 0, w: 1, h: 1 },
    { i: 'suhuf', x: 2, y: 0, w: 1, h: 1 },
  ];
  expect(settleDashboardLayout(tiles, desktopColumns, 'suhuf')).toEqual([
    tiles[2],
    tiles[0],
    { ...tiles[1], y: 1 },
  ]);
});

it('closes entirely blank tracks without repacking around a small gap', () => {
  const tiles = [
    { i: 'first', x: 1, y: 1, w: 2, h: 1 },
    { i: 'second', x: 4, y: 3, w: 2, h: 1 },
  ];
  expect(removeEmptyDashboardTracks(tiles)).toEqual([
    { ...tiles[0], x: 0, y: 0 },
    { ...tiles[1], x: 2, y: 1 },
  ]);
});

it('keeps the default desktop placement without adding any empty tracks', () => {
  const layout = defaultLayouts[desktopColumns];
  expect(removeEmptyDashboardTracks(layout)).toEqual(layout);
});

it('repositions smaller tiles when the later Quran tile needs more room', () => {
  const order = [
    'suhuf',
    'files',
    'family',
    'prayer',
    'qibla',
    'sada',
    'ayah',
    'favourites',
  ];
  const shuffled = order.map((id, y) => ({
    ...defaultLayouts[desktopColumns].find((item) => item.i === id)!,
    x: 0,
    y,
  }));
  const packed = packDashboardLayout(shuffled, desktopColumns);
  expect(packed.map(({ i }) => i)).toEqual(order);
  const cells = new Set<string>();
  for (const { x, y, w, h } of packed) {
    expect(y + h).toBeLessThanOrEqual(wideRows);
    for (let column = x; column < x + w; column += 1) {
      for (let row = y; row < y + h; row += 1) cells.add(`${column}:${row}`);
    }
  }
  expect(cells.size).toBe(57);
});

it('adds the bookshelf to a saved compact layout without moving existing cards', () => {
  const saved = [
    { i: 'prayer', x: 0, y: 0, w: 2, h: 4 },
    { i: 'qibla', x: 2, y: 0, w: 2, h: 4 },
    { i: 'ayah', x: 0, y: 4, w: 4, h: 6 },
    { i: 'sada', x: 0, y: 10, w: 2, h: 4 },
    { i: 'suhuf', x: 3, y: 10, w: 1, h: 2 },
    { i: 'files', x: 2, y: 10, w: 1, h: 2 },
    { i: 'family', x: 2, y: 12, w: 1, h: 2 },
  ];
  const layout = restoreDashboardLayout(JSON.stringify(saved), 4);

  expect(layout).toHaveLength(saved.length + 1);
  expect(layout).toEqual(
    expect.arrayContaining([
      ...saved,
      { i: 'favourites', x: 0, y: 14, w: 4, h: 5 },
    ])
  );
});

it('restores a moved bookshelf and retains the existing desktop tile sizes', () => {
  const rows: Record<string, number> = { favourites: 0, ayah: 3 };
  const saved = defaultLayouts[9].map((item) => ({
    ...item,
    y: rows[item.i] ?? item.y,
  }));
  expect(restoreDashboardLayout(JSON.stringify(saved), 9)).toEqual(
    expect.arrayContaining(saved)
  );
});
