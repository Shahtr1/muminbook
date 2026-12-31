import { useNavigate } from 'react-router-dom';
import { setNavigate } from '@/app/navigation/navigation.service';
import { useRemoveTrailingSlash } from '@/app/navigation/useRemoveTrailingSlash';
import { AppRouteComposition } from './bootstrap/AppRouteComposition';
import { AndroidAppIntegration } from './platform/android/AndroidAppIntegration';
import { isAndroidApp } from './platform/platform';
import { useDocumentTitle } from './seo/hooks/useDocumentTitle';

function App() {
  const navigate = useNavigate();
  setNavigate(navigate);

  useRemoveTrailingSlash();
  useDocumentTitle();

  return isAndroidApp ? (
    <AndroidAppIntegration>
      <AppRouteComposition />
    </AndroidAppIntegration>
  ) : (
    <AppRouteComposition />
  );
}

export default App;
