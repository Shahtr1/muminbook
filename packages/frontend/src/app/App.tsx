import { useLocation, useNavigate } from 'react-router-dom';
import { RemoveTrailingSlash } from '@/app/navigation/RemoveTrailingSlash';
import { setNavigate } from '@/app/navigation/navigation.service';
import { AppRoutes } from './routes';

function getPageTitleFromPath(pathname: string | null) {
  // Normalize non-string inputs
  if (typeof pathname !== 'string') {
    if (pathname == null) pathname = '';
    else pathname = String(pathname);
  }

  // Split and filter out empty segments (handle multiple/trailing slashes)
  const pathSegments = pathname.split('/').filter(Boolean);
  const mainPath = pathSegments.length > 0 ? pathSegments[0] : 'home';

  // Capitalize first letter and return
  return `${mainPath.charAt(0).toUpperCase() + mainPath.slice(1)}`;
}

function App() {
  const navigate = useNavigate();
  setNavigate(navigate);

  const location = useLocation();

  const getPageTitle = () => {
    // Use the exported helper
    return getPageTitleFromPath(location.pathname);
  };

  return (
    <>
      <title>{getPageTitle()}</title>

      <RemoveTrailingSlash />

      <AppRoutes />
    </>
  );
}

export default App;
