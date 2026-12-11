import { useExplorerRoutes } from '../hooks/useExplorerRoutes';
import { Outlet, useLocation } from 'react-router-dom';
import { ExplorerHeader } from '../components/ExplorerHeader';
import { ExplorerToolbar } from '../components/toolbar/ExplorerToolbar';
import { ExplorerSidebar } from '../components/ExplorerSidebar';
import { Flex } from '@chakra-ui/react';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useOverviewResource } from '../hooks/useOverviewResource';
import { Loader } from '@muminbook/web/ui/Loader';
import React from 'react';

export const LibraryLayout = () => {
  const { explorerPath } = useExplorerRoutes();
  const location = useLocation();
  const { overview, isPending, isError } = useOverviewResource();
  const isFolderView =
    location.pathname.startsWith(explorerPath('my-files')) ||
    location.pathname.startsWith(explorerPath('trash'));

  return (
    <Flex flexDirection="column" w="full">
      {isPending && <Loader />}

      {isError && <SomethingWentWrong />}

      {!isPending && !isError && (
        <>
          <ExplorerHeader isFolderView={isFolderView} />
          {isFolderView && <ExplorerToolbar />}
          <Flex h="100%">
            {isFolderView && <ExplorerSidebar overview={overview} />}
            <Outlet />
          </Flex>
        </>
      )}
    </Flex>
  );
};
