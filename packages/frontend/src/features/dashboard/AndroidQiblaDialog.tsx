import { Button } from '@chakra-ui/react';
import { Link } from 'react-router-dom';
import { usePrayers } from '@/features/prayers/usePrayers';
import { QiblaCompass } from './DashboardPrayerCards';

export function AndroidQiblaDialog({ onClose }: { onClose: () => void }) {
  const { state } = usePrayers();
  return (
    <QiblaCompass
      location={state?.settings.location ?? undefined}
      onClose={onClose}
    >
      {state && !state.settings.location && (
        <Button asChild variant="ghost" onClick={onClose}>
          <Link to="/prayers">Set widget location</Link>
        </Button>
      )}
    </QiblaCompass>
  );
}
