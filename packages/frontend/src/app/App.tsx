import { useLocation, useNavigate } from 'react-router-dom';
import { getPageTitleFromPath } from '@/app/navigation/getPageTitleFromPath';
import { setNavigate } from '@/app/navigation/navigation.service';
import { useRemoveTrailingSlash } from '@/app/navigation/useRemoveTrailingSlash';
import { AppRoutes } from './routes';

function App() {
  const navigate = useNavigate();
  setNavigate(navigate);

  const location = useLocation();
  useRemoveTrailingSlash();

  return (
    <>
      <title>{getPageTitleFromPath(location.pathname)}</title>
      <AppRoutes />
    </>
  );
}

export default App;
