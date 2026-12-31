import { useCallback, type CSSProperties, type ReactNode } from 'react';
import { List, type RowComponentProps } from 'react-window';
import type { Recitation } from '../library/catalog';

export const recitationRowHeight = 57;

interface RecitationRowProps {
  tracks: readonly Recitation[];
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
    <div {...ariaAttributes} className="sada-virtual-row" style={style}>
      {renderTrack(tracks[index], index)}
    </div>
  );
}

export function RecitationList({
  tracks,
  renderTrack,
  label,
  className,
}: RecitationRowProps & {
  label: string;
  className?: string;
}) {
  const rowKey = useCallback(
    (index: number, { tracks }: RecitationRowProps) => tracks[index].id,
    []
  );

  return (
    <List
      aria-label={label}
      className={['sada-recitation-list', 'sada-scroll', className]
        .filter(Boolean)
        .join(' ')}
      tabIndex={0}
      defaultHeight={recitationRowHeight * 8}
      rowComponent={RecitationRow}
      rowCount={tracks.length}
      rowHeight={recitationRowHeight}
      rowKey={rowKey}
      rowProps={{ tracks, renderTrack }}
      style={
        {
          '--sada-list-height': `${tracks.length * recitationRowHeight}px`,
        } as CSSProperties
      }
    />
  );
}
