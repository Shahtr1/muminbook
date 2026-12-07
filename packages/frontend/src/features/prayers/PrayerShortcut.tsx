import { Button } from '@chakra-ui/react';
import { Link } from 'react-router-dom';
import { isAndroidApp } from '../../app/platform/platform';

export function PrayerShortcut() {
  if (!isAndroidApp) return null;

  return (
    <Button as={Link} to="/prayers" variant="outline" minH="44px">
      Prayer times &amp; Azan
    </Button>
  );
}
