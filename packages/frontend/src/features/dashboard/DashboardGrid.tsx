import { Box, IconButton, VisuallyHidden } from '@chakra-ui/react';
import {
  DndContext,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useSensor,
  useSensors,
  type DragMoveEvent,
} from '@dnd-kit/core';
import { useParentWidth } from '@muminbook/web/ui/hooks/useParentWidth';
import {
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { LuGrip } from 'react-icons/lu';
import {
  compactGridGap,
  compactRowHeight,
  dashboardCards,
  dashboardLayoutKey,
  desktopColumns,
  dragControls,
  loadDashboardLayout,
  moveDashboardCard,
  shiftDashboardCard,
  wideGridGap,
  wideRowHeight,
  type DashboardCard,
  type DashboardColumns,
  type Layout,
  type LayoutItem,
} from './dashboardLayout';

type DashboardCards = Record<
  DashboardCard,
  { name: string; content: ReactNode }
>;

export function DashboardGrid({
  cards,
  account,
}: {
  cards: DashboardCards;
  account: string;
}) {
  const [containerRef, width] = useParentWidth();
  const cols = width >= 780 ? desktopColumns : width >= 318 ? 4 : 2;
  return (
    <Box ref={containerRef} className="dashboard-grid-container">
      {width > 0 && (
        <Grid
          key={`${account}:${cols}`}
          cards={cards}
          width={width}
          cols={cols}
          account={account}
        />
      )}
    </Box>
  );
}

function gridArea({ x, y, w, h }: LayoutItem) {
  return `${y + 1} / ${x + 1} / span ${h} / span ${w}`;
}

function canGrab(target: EventTarget | null) {
  return target instanceof Element && !target.closest(dragControls);
}

function DraggableTile({
  item,
  keyboardMoving,
  onClickCapture,
  children,
}: {
  item: LayoutItem;
  keyboardMoving: boolean;
  onClickCapture: (event: MouseEvent<HTMLDivElement>) => void;
  children: ReactNode;
}) {
  const { listeners, setNodeRef, isDragging, transform } = useDraggable({
    id: item.i,
  });
  return (
    <div
      ref={setNodeRef}
      className="dashboard-grid-tile"
      data-dashboard-card={item.i}
      data-moving={keyboardMoving || isDragging || undefined}
      data-dragging={isDragging || undefined}
      style={{
        gridArea: gridArea(item),
        transform: transform
          ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
          : undefined,
      }}
      onMouseDown={(event) => {
        if (canGrab(event.target)) listeners?.onMouseDown?.(event);
      }}
      onTouchStart={(event) => {
        if (canGrab(event.target)) listeners?.onTouchStart?.(event);
      }}
      onDragStart={(event) => event.preventDefault()}
      onClickCapture={onClickCapture}
    >
      {children}
    </div>
  );
}

function Grid({
  cards,
  width,
  cols,
  account,
}: {
  cards: DashboardCards;
  width: number;
  cols: DashboardColumns;
  account: string;
}) {
  const key = dashboardLayoutKey(account, cols);
  const isCompact = cols !== desktopColumns;
  const rowHeight = isCompact ? compactRowHeight : wideRowHeight;
  const gap = isCompact ? compactGridGap : wideGridGap;
  const [layout, setLayout] = useState(() =>
    loadDashboardLayout(account, cols)
  );
  const [preview, setPreview] = useState<LayoutItem>();
  const [move, setMove] = useState<{ id: string; original: Layout }>();
  const [announcement, setAnnouncement] = useState('');
  const justDragged = useRef<{ id: string; at: number }>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 300, tolerance: 8 },
    })
  );

  function save(next: Layout) {
    setLayout(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* The current dashboard can still use its in-memory layout. */
    }
  }

  function getDropLayout({ active, delta }: DragMoveEvent) {
    const item = layout.find(({ i }) => i === active.id);
    if (!item) return layout;
    const x = item.x + Math.round(delta.x / ((width + gap) / cols));
    const y = item.y + Math.round(delta.y / (rowHeight + gap));
    return moveDashboardCard(layout, item.i, x, y, cols);
  }

  function moveWithKeyboard(event: KeyboardEvent, id: DashboardCard) {
    if (move?.id !== id) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      save(move.original);
      setMove(undefined);
      setAnnouncement(`Move canceled for ${cards[id].name}.`);
      return;
    }
    const steps = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 };
    const step = steps[event.key as keyof typeof steps];
    if (!step) return;
    event.preventDefault();
    const next = shiftDashboardCard(layout, id, step, cols);
    const destination = next.find(({ i }) => i === id);
    if (!destination) return;
    save(next);
    setAnnouncement(
      `${cards[id].name}, column ${destination.x + 1}, row ${destination.y + 1}.`
    );
  }

  return (
    <div className="dashboard-grid" data-compact={isCompact || undefined}>
      <VisuallyHidden role="status">{announcement}</VisuallyHidden>
      <DndContext
        sensors={sensors}
        accessibility={{
          announcements: {
            onDragStart: ({ active }) =>
              `Picked up ${cards[active.id as DashboardCard].name}.`,
            onDragOver: () => undefined,
            onDragEnd: ({ active }) =>
              `${cards[active.id as DashboardCard].name} placed.`,
            onDragCancel: ({ active }) =>
              `Move canceled for ${cards[active.id as DashboardCard].name}.`,
          },
        }}
        onDragMove={(event) => {
          const target = getDropLayout(event).find(
            ({ i }) => i === event.active.id
          );
          setPreview((current) =>
            current &&
            target &&
            current.x === target.x &&
            current.y === target.y
              ? current
              : target
          );
        }}
        onDragEnd={(event) => {
          justDragged.current = {
            id: String(event.active.id),
            at: performance.now(),
          };
          save(getDropLayout(event));
          setPreview(undefined);
        }}
        onDragCancel={() => setPreview(undefined)}
      >
        <div
          className="dashboard-grid-tiles"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridAutoRows: rowHeight,
            gap,
          }}
        >
          {preview && (
            <div
              className="dashboard-drop-preview"
              aria-hidden="true"
              style={{ gridArea: gridArea(preview) }}
            />
          )}
          {dashboardCards.map((id) => {
            const item = layout.find(({ i }) => i === id);
            if (!item) return null;
            return (
              <DraggableTile
                key={id}
                item={item}
                keyboardMoving={move?.id === id}
                onClickCapture={(event) => {
                  const drag = justDragged.current;
                  if (
                    event.detail &&
                    drag?.id === id &&
                    performance.now() - drag.at < 250
                  ) {
                    event.preventDefault();
                    event.stopPropagation();
                  }
                }}
              >
                {cards[id].content}
                <IconButton
                  variant="ghost"
                  className="dashboard-move"
                  data-dashboard-drag-surface=""
                  position="absolute"
                  top="8px"
                  right="8px"
                  zIndex={2}
                  type="button"
                  aria-label={`Move ${cards[id].name}`}
                  aria-pressed={move?.id === id}
                  onKeyDown={(event) => moveWithKeyboard(event, id)}
                  onClick={() => {
                    if (move?.id === id) {
                      setMove(undefined);
                      setAnnouncement(`${cards[id].name} placed.`);
                    } else {
                      setMove({ id, original: layout });
                      setAnnouncement(
                        `Use the arrow keys to move ${cards[id].name}. Press Enter to place it or Escape to cancel.`
                      );
                    }
                  }}
                >
                  <LuGrip aria-hidden="true" />
                </IconButton>
              </DraggableTile>
            );
          })}
        </div>
      </DndContext>
    </div>
  );
}
