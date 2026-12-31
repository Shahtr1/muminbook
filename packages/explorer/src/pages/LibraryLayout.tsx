import { Flex } from '@chakra-ui/react';
import { matchPath, Outlet, useLocation } from 'react-router-dom';
import { ExplorerHeader } from '../components/ExplorerHeader';
import { useExplorerHistory } from '../routing/hooks/useExplorerHistory';
import { useExplorerRoutes } from '../routing/hooks/useExplorerRoutes';

function ExplorerOutlet() {
  const history = useExplorerHistory();
  return <Outlet context={history} />;
}

export const LibraryLayout = () => {
  const { explorerPath } = useExplorerRoutes();
  const { pathname } = useLocation();
  const isBooksView = matchPath(explorerPath('books'), pathname);

  return (
    <Flex direction="column" w="full" minW={0} minH={0}>
      {isBooksView ? (
        <>
          <ExplorerHeader />
          <Outlet />
        </>
      ) : (
        <ExplorerOutlet />
      )}
    </Flex>
  );
};
