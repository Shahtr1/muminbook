import { Button } from '@chakra-ui/react';
import { Link } from 'react-router-dom';
import { isAndroidApp } from '../../app/platform/platform';

export function PrayerShortcut() {
  if (!isAndroidApp) return null;

  return (
    <Button variant="outline" minH="44px" asChild>
      <Link to="/prayers">Prayer times &amp; Azan</Link>
    </Button>
  );
}
