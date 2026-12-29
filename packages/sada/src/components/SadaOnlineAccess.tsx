import { useSadaPalette } from '../hooks/useSadaPalette';
import { LuArrowUpRight } from '../icons/SadaIcons';
import './sada.css';

const statusLabels = {
  offline: 'Offline · Downloads available',
  checking: 'Connecting to Sada…',
  starting: 'Starting Sada online…',
  guest: 'Log in to use Sada online',
  unavailable: 'Sada online is unavailable',
  ready: '',
};

export function SadaOnlineAccess({
  status,
  onOpen,
  onRetry,
}: {
  status: keyof typeof statusLabels;
  onOpen: () => void;
  onRetry: () => void;
}) {
  const palette = useSadaPalette();
  return (
    <div className="sada-ui sada-online-access" style={palette}>
      <div className="sada-online-pill" data-status={status}>
        <span role="status" className="sada-online-status">
          {statusLabels[status]}
        </span>
        {status === 'ready' && (
          <button type="button" onClick={onOpen}>
            Open Sada online <LuArrowUpRight aria-hidden="true" />
          </button>
        )}
        {status === 'unavailable' && (
          <button
            type="button"
            onClick={onRetry}
            aria-label="Retry Sada online"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
