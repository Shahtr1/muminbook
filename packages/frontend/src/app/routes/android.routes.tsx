import { suhufWindowAppearance } from '@muminbook/suhuf';
import { Route } from 'react-router-dom';
import { SoundCreditsPage } from '@/features/prayers/SoundCreditsPage';
import { PrayersPage } from '@/features/prayers/PrayersPage';
import { androidSadaDownloadsPath } from '../window-apps/sada/sadaPaths';
import { AndroidSadaDownloadsRoute } from '../window-apps/sada/AndroidSadaDownloadsRoute';
import { AndroidSuhufDownloadsRoute } from '../window-apps/suhuf/AndroidSuhufDownloadsRoute';
import { androidSuhufDownloadsPath } from '../window-apps/suhuf/androidSuhufPaths';

export const androidRoutes = (
  <>
    <Route
      path={androidSuhufDownloadsPath}
      element={<AndroidSuhufDownloadsRoute />}
    />
    <Route
      path={androidSadaDownloadsPath}
      element={
        <AndroidSadaDownloadsRoute headerAppearance={suhufWindowAppearance} />
      }
    />
    <Route path="/prayers" element={<PrayersPage />} />
    <Route path="/prayers/sound-credits" element={<SoundCreditsPage />} />
  </>
);
