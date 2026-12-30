import { Route } from 'react-router-dom';
import { SoundCreditsPage } from '@/features/prayers/SoundCreditsPage';
import { PrayersPage } from '@/features/prayers/PrayersPage';
import { androidSadaDownloadsPath } from '../sada/sadaPaths';
import { AndroidSadaDownloadsRoute } from '../sada/AndroidSadaDownloadsRoute';
import { AndroidSuhufDownloadsRoute } from '../suhuf/AndroidSuhufDownloadsRoute';
import { androidSuhufDownloadsPath } from '../suhuf/androidSuhufPaths';

export const androidRoutes = (
  <>
    <Route
      path={androidSuhufDownloadsPath}
      element={<AndroidSuhufDownloadsRoute />}
    />
    <Route
      path={androidSadaDownloadsPath}
      element={<AndroidSadaDownloadsRoute />}
    />
    <Route path="/prayers" element={<PrayersPage />} />
    <Route path="/prayers/sound-credits" element={<SoundCreditsPage />} />
  </>
);
