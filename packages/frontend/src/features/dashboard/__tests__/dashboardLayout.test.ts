import { expect, it } from 'vitest';
import {
  defaultLayouts,
  desktopColumns,
  packDashboardLayout,
  removeEmptyDashboardTracks,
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
  const order = ['suhuf', 'files', 'family', 'prayer', 'qibla', 'sada', 'ayah'];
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
  expect(cells.size).toBe(39);
});
