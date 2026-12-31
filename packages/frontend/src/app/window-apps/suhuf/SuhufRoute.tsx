import { SadaPlaybackSession } from '@muminbook/sada';
import { useParams } from 'react-router-dom';
import { SuhufWindow } from './components/SuhufWindow';
import { suhufPlaybackSessionId } from './suhufPlaybackSessionId';

export function SuhufRoute({
  onSuhufRenamed,
}: {
  onSuhufRenamed: () => void | Promise<void>;
}) {
  const { id } = useParams<'id'>();
  return (
    <SadaPlaybackSession id={suhufPlaybackSessionId(id)}>
      <SuhufWindow id={id} onSuhufRenamed={onSuhufRenamed} />
    </SadaPlaybackSession>
  );
}
