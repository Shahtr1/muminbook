import { useNavigate } from 'react-router-dom';
import { setNavigate } from '@/app/navigation/navigation.service';
import { useRemoveTrailingSlash } from '@/app/navigation/useRemoveTrailingSlash';
import { AndroidAppIntegration } from './platform/android/AndroidAppIntegration';
import { isAndroidApp } from './platform/platform';
import { AppRoutes } from './routes';
import { useDocumentTitle } from './seo/hooks/useDocumentTitle';

function App() {
  const navigate = useNavigate();
  setNavigate(navigate);

  useRemoveTrailingSlash();
  useDocumentTitle();

  return isAndroidApp ? (
    <AndroidAppIntegration>
      <AppRoutes />
    </AndroidAppIntegration>
  ) : (
    <AppRoutes />
  );
}

export default App;
