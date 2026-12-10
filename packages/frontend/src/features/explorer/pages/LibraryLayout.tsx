import { Outlet, useLocation } from 'react-router-dom';
import { ExplorerHeader } from '@/features/explorer/components/ExplorerHeader';
import { ExplorerToolbar } from '@/features/explorer/components/toolbar/ExplorerToolbar';
import { ExplorerSidebar } from '@/features/explorer/components/ExplorerSidebar';
import { Flex } from '@chakra-ui/react';
import { SomethingWentWrong } from '@/ui/SomethingWentWrong';
import { useOverviewResource } from '@/features/explorer/hooks/useOverviewResource';
import { Loader } from '@/ui/Loader';
import React from 'react';

export const LibraryLayout = () => {
  const location = useLocation();
  const { overview, isPending, isError } = useOverviewResource();
  const isFolderView =
    location.pathname.startsWith('/library/my-files') ||
    location.pathname.startsWith('/library/trash');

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
