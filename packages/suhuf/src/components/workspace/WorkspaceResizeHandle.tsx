import { chakra } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useRef, useState } from 'react';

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
  const { surface, brand, icon } = useSemanticColors();
  const drag = useRef<{
    id: number;
    start: number;
    value: number;
    scale: number;
  }>(undefined);
  const [dragging, setDragging] = useState(false);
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
      flex="0 0 1px"
      touchAction="none"
      cursor={vertical ? 'col-resize' : 'row-resize'}
      bg={dragging ? brand.primary : surface.gutter}
      _before={{
        content: '""',
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        boxSize: '2px',
        borderRadius: 'full',
        color: icon.default,
        bg: 'currentColor',
        boxShadow: vertical ? '0 -5px, 0 5px' : '-5px 0, 5px 0',
      }}
      _after={{
        content: '""',
        position: 'absolute',
        inset: vertical ? '0 -8px' : '-8px 0',
      }}
      outline="none"
      _hover={{ bg: brand.primary, _before: { color: brand.primary } }}
      _focusVisible={{ bg: brand.primary, _before: { color: brand.primary } }}
      onPointerDown={(event) => {
        if (drag.current || !event.isPrimary || event.button !== 0) return;
        const parent = event.currentTarget.parentElement!;
        const extent =
          (vertical ? parent.clientWidth : parent.clientHeight) - 1;
        if (extent <= 0) return;
        event.preventDefault();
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
        const next = clamp(values[event.key]);
        if (next !== value) onCommit(next);
      }}
    />
  );
}
