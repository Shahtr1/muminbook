export interface LayoutItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Layout = readonly LayoutItem[];

function bottom(layout: Layout) {
  return Math.max(0, ...layout.map(({ y, h }) => y + h));
}

export const compactGridGap = 12;
export const compactRowHeight = 38;
export const wideGridGap = 18;
export const wideRowHeight = 104;
export const dashboardCards = [
  'prayer',
  'sada',
  'ayah',
  'favourites',
  'qibla',
  'suhuf',
  'files',
  'family',
] as const;
export type DashboardCard = (typeof dashboardCards)[number];
export type DashboardColumns = 2 | 4 | 9;
export const desktopColumns = 9;

const compact: Layout = [
  { i: 'prayer', x: 0, y: 0, w: 2, h: 4 },
  { i: 'sada', x: 2, y: 0, w: 2, h: 4 },
  { i: 'ayah', x: 0, y: 4, w: 4, h: 6 },
  { i: 'favourites', x: 0, y: 10, w: 4, h: 5 },
  { i: 'qibla', x: 0, y: 15, w: 2, h: 4 },
  { i: 'suhuf', x: 2, y: 15, w: 1, h: 2 },
  { i: 'family', x: 3, y: 15, w: 1, h: 2 },
  { i: 'files', x: 2, y: 17, w: 1, h: 2 },
];

const wide: Layout = [
  { i: 'prayer', x: 0, y: 0, w: 3, h: 2 },
  { i: 'sada', x: 0, y: 2, w: 3, h: 2 },
  { i: 'ayah', x: 3, y: 0, w: 6, h: 3 },
  { i: 'favourites', x: 3, y: 3, w: 6, h: 3 },
  { i: 'qibla', x: 0, y: 4, w: 3, h: 2 },
  { i: 'suhuf', x: 0, y: 6, w: 1, h: 1 },
  { i: 'files', x: 1, y: 6, w: 1, h: 1 },
  { i: 'family', x: 2, y: 6, w: 1, h: 1 },
];

export const wideRows = bottom(wide);

const narrow = packInOrder(
  compact.map((item) => ({ ...item, w: item.h === 2 ? 1 : 2 })),
  2
);

export const defaultLayouts: Record<DashboardColumns, Layout> = {
  2: narrow,
  4: compact,
  9: wide,
};

export const dragControls =
  'button:not([data-dashboard-drag-surface]), a, input, select, textarea, [role="slider"], [data-dashboard-scroll], [data-bookshelf-preview]';

export function dashboardLayoutKey(account: string, cols: number) {
  return `muminbook:dashboard:4:${account}:${cols}`;
}

export function clearDashboardLayout(account: string) {
  try {
    for (const cols of [2, 4, 6, 7, 8, 9])
      localStorage.removeItem(dashboardLayoutKey(account, cols));
    for (const cols of [2, 4, 6, 8])
      localStorage.removeItem(`muminbook:dashboard:3:${account}:${cols}`);
    for (const cols of [2, 6, 8, 12])
      localStorage.removeItem(`muminbook:dashboard:2:${account}:${cols}`);
    for (const cols of [2, 4, 12])
      localStorage.removeItem(`muminbook:dashboard:1:${account}:${cols}`);
  } catch {
    /* The mounted layout can still be reset. */
  }
}

export function loadDashboardLayout(account: string, cols: DashboardColumns) {
  try {
    const saved = localStorage.getItem(dashboardLayoutKey(account, cols));
    if (saved) return restoreDashboardLayout(saved, cols);
    const previousColumns = cols === desktopColumns ? 12 : cols === 4 ? 8 : 2;
    return restoreDashboardLayout(
      localStorage.getItem(
        `muminbook:dashboard:2:${account}:${previousColumns}`
      ) ??
        localStorage.getItem(
          `muminbook:dashboard:1:${account}:${cols === 4 ? 4 : previousColumns}`
        ),
      cols,
      previousColumns
    );
  } catch {
    return defaultLayouts[cols];
  }
}

function fitsAt(items: Layout, item: LayoutItem, x: number, y: number) {
  return !items.some(
    (other) =>
      x < other.x + other.w &&
      x + item.w > other.x &&
      y < other.y + other.h &&
      y + item.h > other.y
  );
}

function packDesktop(items: Layout, cols: number): Layout {
  const placed: LayoutItem[] = [];
  function place(index: number): boolean {
    if (index === items.length) return true;
    const item = items[index];
    for (let x = 0; x + item.w <= cols; x += 1) {
      for (let y = 0; y + item.h <= wideRows; y += 1) {
        if (!fitsAt(placed, item, x, y)) continue;
        placed.push({ ...item, x, y });
        if (place(index + 1)) return true;
        placed.pop();
      }
    }
    return false;
  }
  // Retry earlier positions when a small tile would leave no slot for a later tall one.
  return place(0) ? placed : items;
}

function packInOrder(items: Layout, cols: number) {
  if (cols === desktopColumns) return packDesktop(items, cols);
  const packed: LayoutItem[] = [];
  for (const item of items) {
    let x = 0;
    let y = 0;
    while (!fitsAt(packed, item, x, y)) {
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

const readingOrder = (layout: Layout, cols: DashboardColumns) =>
  [...layout].sort((a, b) =>
    cols === desktopColumns ? a.x - b.x || a.y - b.y : a.y - b.y || a.x - b.x
  );

export function packDashboardLayout(layout: Layout, cols: DashboardColumns) {
  return packInOrder(readingOrder(layout, cols), cols);
}

export function removeEmptyDashboardTracks(layout: Layout): Layout {
  const occupied = (position: 'x' | 'y', span: 'w' | 'h') =>
    [
      ...new Set(
        layout.flatMap((item) =>
          Array.from(
            { length: item[span] },
            (_, index) => item[position] + index
          )
        )
      ),
    ].sort((a, b) => a - b);
  const columns = occupied('x', 'w');
  const rows = occupied('y', 'h');
  return layout.map((item) => ({
    ...item,
    x: columns.indexOf(item.x),
    y: rows.indexOf(item.y),
  }));
}

export function settleDashboardLayout(
  layout: Layout,
  cols: DashboardColumns,
  movedId?: string
): Layout {
  const items = readingOrder(layout, cols);
  const moved = items.find(({ i }) => i === movedId);
  const placed: LayoutItem[] = moved ? [moved] : [];
  const displaced: LayoutItem[] = [];
  for (const item of items) {
    if (item === moved) continue;
    (fitsAt(placed, item, item.x, item.y) ? placed : displaced).push(item);
  }

  for (const item of displaced) {
    const limit = Math.max(bottom(layout), bottom(placed));
    let best: { x: number; y: number; distance: number } | undefined;
    // Prefer the leftmost column when two positions are equally close.
    for (let x = 0; x + item.w <= cols; x += 1) {
      for (let y = 0; y + item.h <= limit; y += 1) {
        const distance = Math.abs(x - item.x) + Math.abs(y - item.y);
        if ((!best || distance < best.distance) && fitsAt(placed, item, x, y))
          best = { x, y, distance };
      }
    }
    const { x, y } = best ?? { x: 0, y: limit };
    placed.push({ ...item, x, y });
  }
  return removeEmptyDashboardTracks(placed);
}

export function shiftDashboardCard(
  layout: Layout,
  id: string,
  offset: number,
  cols: DashboardColumns
) {
  const items = readingOrder(layout, cols);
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
    const moved = packed.find((entry) => entry.i === id);
    if (moved && (moved.x !== item.x || moved.y !== item.y)) return packed;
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
  const limit = bottom(layout);
  return settleDashboardLayout(
    layout.map((item) =>
      item.i === id
        ? {
            ...item,
            x: Math.max(0, Math.min(cols - item.w, x)),
            y: Math.max(0, Math.min(limit - item.h, y)),
          }
        : item
    ),
    cols,
    id
  );
}

export function restoreDashboardLayout(
  value: string | null,
  cols: DashboardColumns,
  previousColumns?: number
): Layout {
  const defaults = defaultLayouts[cols];
  try {
    const stored: unknown = value && JSON.parse(value);
    if (!Array.isArray(stored)) return defaults;
    const hasShelf = stored.some((item) => item?.i === 'favourites');
    const items = hasShelf
      ? defaults
      : defaults.filter(({ i }) => i !== 'favourites');
    if (stored.length !== items.length) return defaults;
    let layout: Layout = items.map((item) => {
      const saved = stored.find((candidate) => candidate?.i === item.i);
      if (
        !saved ||
        !Number.isInteger(saved.x) ||
        !Number.isInteger(saved.y) ||
        saved.x < 0 ||
        saved.y < 0 ||
        (previousColumns === undefined
          ? saved.x + item.w > cols
          : saved.x >= previousColumns) ||
        saved.y + item.h > 120
      )
        throw new Error('Invalid dashboard position');
      return { ...item, x: saved.x as number, y: saved.y as number };
    });
    if (previousColumns !== undefined)
      layout = packDashboardLayout(layout, cols);
    if (!hasShelf) {
      const shelf = defaults.find(({ i }) => i === 'favourites')!;
      const ayah = layout.find(({ i }) => i === 'ayah')!;
      const belowAyah = ayah.y + ayah.h;
      const position = fitsAt(layout, shelf, ayah.x, belowAyah)
        ? { x: ayah.x, y: belowAyah }
        : { x: ayah.x, y: bottom(layout) };
      layout = [...layout, { ...shelf, ...position }];
    }
    return settleDashboardLayout(layout, cols);
  } catch {
    return defaults;
  }
}
