import { chakra, type SystemStyleObject } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useRef, useState } from 'react';
import { suhufActiveAccent } from '../../suhufIdentity';
import { workspaceDividerSize } from './workspaceAppearance';

export function WorkspaceResizeHandle({
  label,
  controls,
  vertical,
  value,
  min,
  max,
  pixels = false,
  reverse = false,
  onPreview,
  onCommit,
}: {
  label: string;
  controls: string;
  vertical: boolean;
  value: number;
  min: number;
  max: number;
  pixels?: boolean;
  reverse?: boolean;
  onPreview: (value: number | undefined) => void;
  onCommit: (value: number) => void;
}) {
  const { icon } = useSemanticColors();
  const drag = useRef<{
    id: number;
    start: number;
    value: number;
    scale: number;
  }>(undefined);
  const [dragging, setDragging] = useState(false);
  const [pointerFocused, setPointerFocused] = useState(false);
  const highlight: SystemStyleObject = {
    '&::before': { bg: suhufActiveAccent },
    '& > span': { visibility: 'hidden' },
  };
  const clamp = (next: number) =>
    Math.round(Math.max(min, Math.min(max, next)));
  const finish = () => {
    drag.current = undefined;
    onPreview(undefined);
    setDragging(false);
  };

  return (
    <chakra.div
      role="separator"
      aria-label={label}
      aria-controls={controls}
      aria-orientation={vertical ? 'vertical' : 'horizontal'}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={pixels ? `${value} pixels` : `${value}%`}
      tabIndex={0}
      position="relative"
      zIndex={4}
      flex={`0 0 ${workspaceDividerSize}px`}
      data-dragging={dragging ? '' : undefined}
      data-pointer-focused={pointerFocused ? '' : undefined}
      touchAction="none"
      cursor={vertical ? 'col-resize' : 'row-resize'}
      _after={{
        content: '""',
        position: 'absolute',
        inset: vertical ? '0 -6px' : '-6px 0',
      }}
      outline="none"
      css={{
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: '2px',
          borderRadius: 'full',
          bg: 'transparent',
        },
        '&:is(:focus-visible:not([data-pointer-focused]), [data-dragging])':
          highlight,
        '@media (hover: hover)': {
          '&:hover': highlight,
        },
      }}
      onPointerDown={(event) => {
        if (drag.current || !event.isPrimary || event.button !== 0) return;
        const handle = event.currentTarget;
        const parent = handle.parentElement!;
        const extent = vertical
          ? parent.clientWidth - handle.offsetWidth
          : parent.clientHeight - handle.offsetHeight;
        if (extent <= 0) return;
        event.preventDefault();
        setPointerFocused(true);
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
          id: event.pointerId,
          start: vertical ? event.clientX : event.clientY,
          value,
          scale: (reverse ? -1 : 1) * (pixels ? 1 : 100 / extent),
        };
        setDragging(true);
      }}
      onPointerMove={(event) => {
        const active = drag.current;
        if (active?.id !== event.pointerId) return;
        const coordinate = vertical ? event.clientX : event.clientY;
        onPreview(
          clamp(active.value + (coordinate - active.start) * active.scale)
        );
      }}
      onPointerUp={(event) => {
        const active = drag.current;
        if (active?.id !== event.pointerId) return;
        const coordinate = vertical ? event.clientX : event.clientY;
        const next = clamp(
          active.value + (coordinate - active.start) * active.scale
        );
        if (next !== active.value) onCommit(next);
        finish();
      }}
      onLostPointerCapture={(event) => {
        if (drag.current?.id === event.pointerId) finish();
      }}
      onPointerCancel={(event) => {
        if (drag.current?.id === event.pointerId) finish();
      }}
      onBlur={() => setPointerFocused(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && drag.current) {
          finish();
          return;
        }
        const increase = vertical ? 'ArrowRight' : 'ArrowDown';
        const decrease = vertical ? 'ArrowLeft' : 'ArrowUp';
        const step = (pixels ? 16 : 5) * (reverse ? -1 : 1);
        const values: Record<string, number> = {
          Home: min,
          End: max,
          [increase]: value + step,
          [decrease]: value - step,
        };
        if (!Object.hasOwn(values, event.key)) return;
        event.preventDefault();
        setPointerFocused(false);
        const next = clamp(values[event.key]);
        if (next !== value) onCommit(next);
      }}
    >
      <chakra.span
        aria-hidden="true"
        position="absolute"
        top="50%"
        left="50%"
        transform="translate(-50%, -50%)"
        boxSize="2px"
        borderRadius="full"
        color={icon.default}
        bg="currentColor"
        boxShadow={vertical ? '0 -4px, 0 4px' : '-4px 0, 4px 0'}
        pointerEvents="none"
      />
    </chakra.div>
  );
}
