import { Box, IconButton, VisuallyHidden } from '@chakra-ui/react';
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  GridLayout,
  noCompactor,
  useContainerWidth,
  type Layout,
} from 'react-grid-layout';
import { LuGrip } from 'react-icons/lu';
import {
  dashboardCards,
  dashboardLayoutKey,
  defaultLayouts,
  dragControls,
  gridGap,
  packDashboardLayout,
  restoreDashboardLayout,
  rowHeight,
  shiftDashboardCard,
  type DashboardCard,
  type DashboardColumns,
} from './dashboardLayout';
import { useDashboardTouchDrag } from './hooks/useDashboardTouchDrag';
import 'react-grid-layout/css/styles.css';

export function DashboardGrid({
  cards,
  account,
}: {
  cards: Record<DashboardCard, { name: string; content: ReactNode }>;
  account: string;
}) {
  const { width, containerRef, mounted } = useContainerWidth({
    measureBeforeMount: true,
  });
  const columns = width >= 780 ? 12 : width >= 318 ? 8 : 2;
  return (
    <Box ref={containerRef} className="dashboard-grid-container">
      {mounted && (
        <Grid
          key={`${account}:${columns}`}
          cards={cards}
          width={width}
          cols={columns}
          account={account}
        />
      )}
    </Box>
  );
}

function Grid({
  cards,
  width,
  cols,
  account,
}: {
  cards: Record<DashboardCard, { name: string; content: ReactNode }>;
  width: number;
  cols: DashboardColumns;
  account: string;
}) {
  const key = dashboardLayoutKey(account, cols);
  const [layout, setLayout] = useState(() => {
    try {
      return restoreDashboardLayout(
        localStorage.getItem(key) ??
          (cols === 8
            ? localStorage.getItem(dashboardLayoutKey(account, 6))
            : null) ??
          localStorage.getItem(`muminbook:dashboard:1:${account}:${cols}`),
        cols
      );
    } catch {
      return defaultLayouts[cols];
    }
  });
  const [touch, setTouch] = useState<{ layout: Layout; id?: string }>();
  const [move, setMove] = useState<{ id: string; original: Layout }>();
  const [announcement, setAnnouncement] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const justDragged = useRef<{ id: string; at: number }>(null);

  function save(next: Layout) {
    setLayout(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* The current dashboard can still use its in-memory layout. */
    }
  }

  useDashboardTouchDrag(
    containerRef,
    layout,
    cols,
    (next, id) => setTouch(next && { layout: next, id }),
    (next) => save(packDashboardLayout(next, cols))
  );

  function moveWithKeyboard(event: KeyboardEvent, id: DashboardCard) {
    if (move?.id !== id) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      save(move.original);
      setMove(undefined);
      setAnnouncement(`Move canceled for ${cards[id].name}.`);
      return;
    }
    const steps = {
      ArrowUp: -1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowRight: 1,
    };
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
    <div ref={containerRef} className="dashboard-grid">
      <VisuallyHidden role="status">{announcement}</VisuallyHidden>
      <GridLayout
        width={width}
        layout={touch?.layout ?? layout}
        compactor={noCompactor}
        gridConfig={{
          cols,
          margin: [gridGap, gridGap],
          containerPadding: [0, 0],
          rowHeight,
        }}
        dragConfig={{ cancel: dragControls, allowMobileScroll: true }}
        resizeConfig={{ enabled: false }}
        onDragStop={(next, previous) => {
          if (previous)
            justDragged.current = { id: previous.i, at: performance.now() };
          save(packDashboardLayout(next, cols));
        }}
      >
        {dashboardCards.map((id) => (
          <div
            key={id}
            data-dashboard-card={id}
            data-moving={move?.id === id || touch?.id === id || undefined}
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
          </div>
        ))}
      </GridLayout>
    </div>
  );
}
