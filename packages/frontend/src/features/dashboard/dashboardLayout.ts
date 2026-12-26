import {
  bottom,
  cloneLayout,
  moveElement,
  type Layout,
  type LayoutItem,
} from 'react-grid-layout/core';

export const gridGap = 18;
export const rowHeight = 43;
export const dashboardCards = [
  'prayer',
  'qibla',
  'ayah',
  'sada',
  'suhuf',
  'files',
  'family',
] as const;
export type DashboardCard = (typeof dashboardCards)[number];
export type DashboardColumns = 2 | 8 | 12;

const compact: Layout = [
  { i: 'prayer', x: 0, y: 0, w: 4, h: 4 },
  { i: 'qibla', x: 4, y: 0, w: 4, h: 4 },
  { i: 'ayah', x: 0, y: 4, w: 8, h: 7 },
  { i: 'sada', x: 0, y: 11, w: 4, h: 4 },
  { i: 'suhuf', x: 4, y: 11, w: 2, h: 2 },
  { i: 'files', x: 6, y: 11, w: 2, h: 2 },
  { i: 'family', x: 4, y: 13, w: 2, h: 2 },
];

const wide: Layout = [
  { i: 'prayer', x: 0, y: 0, w: 3, h: 4 },
  { i: 'qibla', x: 0, y: 4, w: 3, h: 4 },
  { i: 'ayah', x: 3, y: 0, w: 9, h: 8 },
  { i: 'sada', x: 0, y: 8, w: 3, h: 4 },
  { i: 'suhuf', x: 3, y: 8, w: 3, h: 2 },
  { i: 'files', x: 6, y: 8, w: 3, h: 2 },
  { i: 'family', x: 9, y: 8, w: 3, h: 2 },
];

const narrow = packInOrder(
  compact.map((item) => ({ ...item, w: item.h === 2 ? 1 : 2 })),
  2
);

export const defaultLayouts: Record<DashboardColumns, Layout> = {
  2: narrow,
  8: compact,
  12: wide,
};

export const dragControls =
  'button:not([data-dashboard-drag-surface]), a, input, select, textarea, [role="slider"], [data-dashboard-scroll]';

export function dashboardLayoutKey(account: string, cols: number) {
  return `muminbook:dashboard:2:${account}:${cols}`;
}

export function clearDashboardLayout(account: string) {
  try {
    for (const cols of [2, 6, 8, 12])
      localStorage.removeItem(dashboardLayoutKey(account, cols));
    for (const cols of [2, 4, 12])
      localStorage.removeItem(`muminbook:dashboard:1:${account}:${cols}`);
  } catch {
    /* The mounted layout can still be reset. */
  }
}

function packInOrder(items: Layout, cols: number) {
  const packed: LayoutItem[] = [];
  for (const item of items) {
    const fits = (x: number, y: number) =>
      !packed.some(
        (other) =>
          x < other.x + other.w &&
          x + item.w > other.x &&
          y < other.y + other.h &&
          y + item.h > other.y
      );
    let x = 0;
    let y = 0;
    while (!fits(x, y)) {
      x += 1;
      if (x + item.w > cols) {
        x = 0;
        y += 1;
      }
    }
    packed.push({ ...item, x, y });
  }
  return packed;
}

const readingOrder = (layout: Layout) =>
  [...layout].sort((a, b) => a.y - b.y || a.x - b.x);

export function packDashboardLayout(layout: Layout, cols: DashboardColumns) {
  return packInOrder(readingOrder(layout), cols);
}

export function shiftDashboardCard(
  layout: Layout,
  id: string,
  offset: number,
  cols: DashboardColumns
) {
  const items = readingOrder(layout);
  const index = items.findIndex(({ i }) => i === id);
  if (index < 0 || offset === 0) return layout;
  const item = items[index];
  for (
    let destination = index + offset;
    destination >= 0 && destination < items.length;
    destination += offset
  ) {
    const reordered = items.filter((entry) => entry.i !== id);
    reordered.splice(destination, 0, item);
    const packed = packInOrder(reordered, cols);
    const moved = packed[destination];
    if (moved.x !== item.x || moved.y !== item.y) return packed;
  }
  return layout;
}

export function moveDashboardCard(
  layout: Layout,
  id: string,
  x: number,
  y: number,
  cols: DashboardColumns
) {
  const draft = cloneLayout(layout);
  const item = draft.find(({ i }) => i === id);
  if (!item) return layout;
  return moveElement(
    draft,
    item,
    Math.max(0, Math.min(cols - item.w, x)),
    Math.max(0, Math.min(bottom(layout), y)),
    true,
    false,
    null,
    cols
  );
}

export function restoreDashboardLayout(
  value: string | null,
  cols: DashboardColumns
): Layout {
  const defaults = defaultLayouts[cols];
  try {
    const stored: unknown = value && JSON.parse(value);
    if (!Array.isArray(stored) || stored.length !== defaults.length)
      return defaults;
    const layout = defaults.map((item) => {
      const saved = stored.find((candidate) => candidate?.i === item.i);
      if (
        !saved ||
        !Number.isInteger(saved.x) ||
        !Number.isInteger(saved.y) ||
        saved.x < 0 ||
        saved.y < 0 ||
        saved.x >= cols ||
        saved.y + item.h > 120
      )
        throw new Error('Invalid dashboard position');
      return { ...item, x: saved.x as number, y: saved.y as number };
    });
    return packDashboardLayout(layout, cols);
  } catch {
    return defaults;
  }
}
