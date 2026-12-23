import {
  Flex,
  Text,
  useBreakpointValue,
  type FlexProps,
} from '@chakra-ui/react';
import { useLocation } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '../icons/chakraIcons';
import { motion } from 'framer-motion';
import { SidebarItem, type SidebarEntry } from './SidebarItem';
import { useSemanticColors } from '../theme/hooks/useSemanticColors';

export const Sidebar = ({
  items = [],
  label,
  closeable = true,
  expandedWidth = '250px',
  desktopHeight = '100%',
  activePath,
}: {
  items?: SidebarEntry[];
  label?: string;
  closeable?: boolean;
  expandedWidth?: FlexProps['w'];
  desktopHeight?: FlexProps['h'];
  activePath?: string;
}) => {
  const { surface } = useSemanticColors();
  const location = useLocation();

  const isSmallScreen = useBreakpointValue({
    base: true,
    sm: false,
  });
  const isMediumScreen = useBreakpointValue({
    base: true,
    md: false,
  });

  const [isOpen, setIsOpen] = useState(!isMediumScreen);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setIsOpen(!isMediumScreen);
  }, [isMediumScreen]);

  useEffect(() => {
    setIsReady(true);
  }, []);

  const bgColor = surface.elevated;

  const flexDirection = isSmallScreen ? 'row' : 'column';
  const height = isSmallScreen ? 'auto' : desktopHeight;
  const width = isSmallScreen ? '100%' : isOpen ? expandedWidth : 'auto';

  const activeItemRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const items = itemsRef.current;
    const active = activeItemRef.current;
    if (!items || !active) return;
    // Keep the active item visible by scrolling only the navigation list.
    const bounds = items.getBoundingClientRect();
    const row = active.getBoundingClientRect();
    if (isSmallScreen) {
      if (row.left < bounds.left) items.scrollLeft += row.left - bounds.left;
      else if (row.right > bounds.right)
        items.scrollLeft += row.right - bounds.right;
    } else {
      if (row.top < bounds.top) items.scrollTop += row.top - bounds.top;
      else if (row.bottom > bounds.bottom)
        items.scrollTop += row.bottom - bounds.bottom;
    }
  }, [activePath, location.pathname, isSmallScreen, isOpen, isReady]);

  if (!isReady) {
    return null;
  }

  const toggle = () => {
    return (
      <Flex
        asChild
        position="absolute"
        right={-4}
        top="50%"
        transform="translateY(-50%)"
        backgroundColor={bgColor}
        borderLeft="none"
        borderBottomRightRadius="sm"
        borderTopRightRadius="sm"
        align="center"
        cursor="pointer"
        height={14}
      >
        <button
          type="button"
          aria-label={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <ChevronLeftIcon /> : <ChevronRightIcon />}
        </button>
      </Flex>
    );
  };

  return (
    <Flex
      position="relative"
      flexDirection={flexDirection}
      h={height}
      w={width}
      minH={0}
      minW={0}
      flexShrink={0}
      backgroundColor={bgColor}
    >
      {label && isOpen && !isSmallScreen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isOpen ? 1 : 0 }}
          transition={{ duration: 0.3 }}
          style={{ display: isOpen ? 'block' : 'none', flexShrink: 0 }}
        >
          <Text fontWeight="600" fontSize={25} p="20px">
            {label}
          </Text>
        </motion.div>
      )}
      {closeable && !isSmallScreen && toggle()}

      <Flex
        ref={itemsRef}
        flex="1"
        minH={0}
        minW={0}
        flexDir={flexDirection}
        gap={isSmallScreen ? 5 : 3}
        overflowY={isSmallScreen ? 'hidden' : 'auto'}
        overflowX={isSmallScreen ? 'auto' : 'hidden'}
        overscrollBehavior="contain"
        css={
          (!isOpen || isSmallScreen) && {
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            '&::-webkit-scrollbar': {
              display: 'none',
            },
          }
        }
        marginTop={isSmallScreen ? 0 : 2}
      >
        {items.map((item, index) => {
          const active = Boolean(
            item.link && (activePath ?? location.pathname).includes(item.link)
          );
          return (
            <SidebarItem
              key={index}
              ref={active ? activeItemRef : null}
              item={item}
              isOpen={isOpen}
              active={active}
              activePath={activePath}
            ></SidebarItem>
          );
        })}
      </Flex>
    </Flex>
  );
};
