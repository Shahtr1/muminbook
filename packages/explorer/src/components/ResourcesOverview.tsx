import { useExplorerRoutes } from '../hooks/useExplorerRoutes';
import { Box, Flex, Text } from '@chakra-ui/react';

import { Tooltip } from '@muminbook/web/ui/tooltip';
import { BsPinAngle, BsPinAngleFill } from 'react-icons/bs';
import { useTogglePinResource } from '../hooks/useTogglePinResource';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

const OverviewItem = ({ item, isPinned }) => {
  const { text, surface } = useSemanticColors();
  const { mutate: togglePinResource } = useTogglePinResource();
  const { getResourcePath, explorerPath } = useExplorerRoutes();
  const location = useLocation();
  const activePath = decodeURIComponent(getResourcePath(location.pathname));
  const navigate = useNavigate();
  const activeBg = surface.subtle;
  const textDefaultColor = text.primary;

  const togglePin = (e) => {
    e.stopPropagation();
    if (item.name !== 'my-files') {
      togglePinResource({
        id: item._id,
        pinned: isPinned,
      });
    }
  };

  const goTo = (path) => {
    if (path) {
      navigate(explorerPath(path.replace('lost+found', 'lost%2Bfound')));
    }
  };

  return (
    <Flex key={item._id} w="100%" py="1px" px={2}>
      <Flex
        w="100%"
        role="group"
        cursor="pointer"
        align="center"
        justify="space-between"
        _hover={{ bg: activeBg }}
        borderRadius="sm"
        px={1}
        py="1px"
        onClick={() => goTo(item.path)}
      >
        <Tooltip
          content={item.name}
          showArrow
          positioning={{
            placement: 'bottom',
          }}
        >
          <Text
            fontSize="text13"
            whiteSpace="nowrap"
            overflow="hidden"
            textOverflow="ellipsis"
            _groupHover={{ color: 'brand.600' }}
            color={activePath === item.path ? 'brand.600' : textDefaultColor}
          >
            {item.name === 'my-files' ? 'My Files' : item.name}
          </Text>
        </Tooltip>

        {isPinned ? (
          <BsPinAngleFill size={14} onClick={togglePin} />
        ) : (
          <Box display="none" _groupHover={{ display: 'inline-block' }}>
            <BsPinAngle size={14} onClick={togglePin} />
          </Box>
        )}
      </Flex>
    </Flex>
  );
};

export const ResourcesOverview = ({ overview }) => {
  const { pinned, quickAccess } = overview;

  return (
    <Flex flexDir="column" maxH="180px" minH="145px" overflowY="auto">
      {pinned.map((item) => (
        <OverviewItem key={item._id} item={item} isPinned={true} />
      ))}
      {quickAccess.map((item) => (
        <OverviewItem key={item._id} item={item} isPinned={false} />
      ))}
    </Flex>
  );
};
