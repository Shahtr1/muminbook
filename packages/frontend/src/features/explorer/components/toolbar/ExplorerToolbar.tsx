import spacings from '@/ui/theme/spacings';
import { Box, Flex } from '@chakra-ui/react';
import { useColorModeValue } from '@/app/platform/ColorMode';
import { XBreadCrumb } from '@/features/explorer/components/XBreadCrumb';
import { useEffect, useRef, useState } from 'react';
import { AddMenu } from '@/features/explorer/components/toolbar/AddMenu';
import { useCreateResource } from '@/features/explorer/hooks/useCreateResource';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { useLocation } from 'react-router-dom';

export const ExplorerToolbar = () => {
  const { overlay } = useSemanticColors();
  const bgColor = useColorModeValue('bg.light', 'bg.dark');
  const location = useLocation();
  const boxShadowColor = overlay.subtle;

  const headerRef = useRef<HTMLDivElement>(null);
  const navbarHeight = parseInt(spacings.space['navbar-height']);

  const [isSticky, setIsSticky] = useState(false);
  useEffect(() => {
    const handleScroll = () => {
      if (headerRef.current) {
        const offset = headerRef.current.getBoundingClientRect().top;
        setIsSticky(offset <= +navbarHeight);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isMyFilesView = location.pathname.includes('/reading/my-files');

  const { mutate: createResource } = useCreateResource();

  const addNew = ({ type, name }) => {
    let path = location.pathname;

    if (path.startsWith('/reading')) {
      path = path.replace('/reading/', '');
    }

    createResource({ name, type, path });
  };

  return (
    <Flex
      ref={headerRef}
      align="center"
      justify="space-between"
      bg={bgColor}
      position="sticky"
      top="0"
      zIndex="1099"
      py={2}
      boxShadow={isSticky ? `0px 2px 2px -2px ${boxShadowColor}` : 'none'}
      gap={2}
      px={{ base: 2, sm: 8 }}
    >
      <Box flex="1" overflowX="auto">
        <XBreadCrumb />
      </Box>
      {isMyFilesView && (
        <AddMenu data-testid="explorer-add" onCreate={addNew} />
      )}
    </Flex>
  );
};
