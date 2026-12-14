import { useCallback, type CSSProperties, type ReactNode } from 'react';
import { List, type RowComponentProps } from 'react-window';
import type { Recitation } from '../catalog';

const rowHeight = 57;

interface RecitationRowProps {
  tracks: Recitation[];
  renderTrack: (track: Recitation, index: number) => ReactNode;
}

function RecitationRow({
  ariaAttributes,
  index,
  style,
  tracks,
  renderTrack,
}: RowComponentProps<RecitationRowProps>) {
  return (
    <div {...ariaAttributes} className="player-virtual-row" style={style}>
      {renderTrack(tracks[index], index)}
    </div>
  );
}

export function RecitationList({
  tracks,
  renderTrack,
  label,
  className,
  scrollElement,
}: RecitationRowProps & {
  label: string;
  className?: string;
  scrollElement?: HTMLElement | null;
}) {
  const rowKey = useCallback(
    (index: number, { tracks }: RecitationRowProps) => tracks[index].id,
    []
  );

  return (
    <List
      aria-label={label}
      className={
        className
          ? `player-recitation-list ${className}`
          : 'player-recitation-list'
      }
      tabIndex={0}
      defaultHeight={rowHeight * 8}
      rowComponent={RecitationRow}
      rowCount={tracks.length}
      rowHeight={rowHeight}
      rowKey={rowKey}
      rowProps={{ tracks, renderTrack }}
      scrollElement={scrollElement}
      style={
        {
          '--player-list-height': `${tracks.length * rowHeight}px`,
        } as CSSProperties
      }
    />
  );
}
