import { Box, Flex } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId, type ReactNode } from 'react';
import {
  LuChevronDown,
  LuChevronUp,
  LuChevronLeft,
  LuChevronRight,
} from 'react-icons/lu';
import { suhufActiveAccent } from '../../suhufIdentity';
import { WorkspaceAction } from './WorkspaceAction';

export function CollapsibleWorkspaceBar({
  position,
  label,
  controlsLabel,
  expanded,
  onToggle,
  children,
}: {
  position: 'top' | 'bottom' | 'right';
  label: string;
  controlsLabel: string;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const { surface } = useSemanticColors();
  const contentId = useId();
  const bottom = position === 'bottom';
  const edge = expanded ? 'calc(100% - 1px)' : 0;
  const borderColor = expanded ? surface.gutter : suhufActiveAccent;

  if (position === 'right')
    return (
      <Flex
        role="group"
        aria-label={label}
        minH={0}
        h="full"
        flexShrink={0}
        bg={surface.base}
        borderLeftWidth="1px"
        borderColor={surface.gutter}
      >
        <WorkspaceAction
          label={`${expanded ? 'Hide' : 'Show'} ${controlsLabel}`}
          icon={expanded ? LuChevronRight : LuChevronLeft}
          iconSize={14}
          tooltipPlacement="left"
          css={{ w: '20px', minW: '20px', alignSelf: 'center' }}
          aria-controls={contentId}
          aria-expanded={expanded}
          onClick={onToggle}
        />
        <Box
          id={contentId}
          hidden={!expanded}
          minH={0}
          w="clamp(120px, 25vw, 240px)"
          display={expanded ? 'flex' : 'none'}
        >
          {children}
        </Box>
      </Flex>
    );

  return (
    <Flex
      role="group"
      aria-label={label}
      position="relative"
      zIndex={5}
      align="center"
      justify="center"
      flexShrink={0}
      _before={{
        content: '""',
        position: 'absolute',
        ...(bottom ? { top: 0 } : { bottom: expanded ? 0 : '-1px' }),
        insetInline: 0,
        h: '1px',
        bg: borderColor,
        pointerEvents: 'none',
      }}
    >
      <Box
        position="absolute"
        zIndex={1}
        left="50%"
        {...(bottom ? { bottom: expanded ? edge : 0 } : { top: edge })}
        transform="translateX(-50%)"
        borderRadius={bottom ? '999px 999px 0 0' : '0 0 999px 999px'}
        bg={expanded ? surface.base : suhufActiveAccent}
        borderWidth="1px"
        {...(bottom ? { borderBottomWidth: 0 } : { borderTopWidth: 0 })}
        borderColor={borderColor}
        overflow="hidden"
      >
        <WorkspaceAction
          label={`${expanded ? 'Hide' : 'Show'} ${controlsLabel}`}
          icon={expanded === bottom ? LuChevronDown : LuChevronUp}
          iconSize={14}
          tooltipPlacement={bottom ? 'top' : 'bottom'}
          css={{
            w: '36px',
            h: '18px',
            color: expanded ? undefined : 'white',
            _hover: expanded
              ? undefined
              : { bg: 'transparent', color: 'white' },
          }}
          aria-controls={contentId}
          aria-expanded={expanded}
          onClick={onToggle}
        />
      </Box>
      <Box id={contentId} hidden={!expanded} w="full">
        {children}
      </Box>
    </Flex>
  );
}
