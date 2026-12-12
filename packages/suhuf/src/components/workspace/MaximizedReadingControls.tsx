import { Box, Flex, Text } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId, useState, type ReactNode } from 'react';
import { LuChevronDown, LuChevronUp, LuMinimize } from 'react-icons/lu';
import { suhufActiveAccent } from '../../suhufIdentity';
import { WorkspaceAction } from './WorkspaceAction';

export function MaximizedReadingControls({
  title,
  splitControl,
  toolbarsControl,
  onRestore,
}: {
  title: string;
  splitControl: ReactNode;
  toolbarsControl?: ReactNode;
  onRestore: () => void;
}) {
  const { surface, text } = useSemanticColors();
  const [expanded, setExpanded] = useState(true);
  const actionsId = useId();

  return (
    <Flex
      role="group"
      aria-label="Maximized reading controls"
      position="relative"
      zIndex={5}
      align="center"
      justify="center"
      h={expanded ? '40px' : 0}
      flexShrink={0}
      _before={{
        content: '""',
        position: 'absolute',
        bottom: expanded ? 0 : '-1px',
        insetInline: 0,
        h: '1px',
        bg: expanded ? surface.gutter : suhufActiveAccent,
        pointerEvents: 'none',
      }}
    >
      <Box
        position="absolute"
        zIndex={1}
        left="50%"
        top={expanded ? 'calc(100% - 1px)' : 0}
        transform="translateX(-50%)"
        borderRadius="0 0 999px 999px"
        bg={expanded ? surface.base : suhufActiveAccent}
        borderWidth="1px"
        borderTopWidth={0}
        borderColor={expanded ? surface.gutter : suhufActiveAccent}
        overflow="hidden"
      >
        <WorkspaceAction
          label={expanded ? 'Hide reading controls' : 'Show reading controls'}
          icon={expanded ? LuChevronUp : LuChevronDown}
          iconSize={14}
          css={{
            w: '36px',
            h: '18px',
            color: expanded ? undefined : 'white',
            _hover: expanded
              ? undefined
              : { bg: 'transparent', color: 'white' },
          }}
          aria-controls={actionsId}
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
        />
      </Box>
      <Flex
        id={actionsId}
        display={expanded ? 'flex' : 'none'}
        maxW="calc(100% - 24px)"
        align="center"
        gap={1}
      >
        <Text
          minW={0}
          truncate
          fontSize="sm"
          fontWeight="medium"
          color={text.primary}
        >
          {title}
        </Text>
        {splitControl}
        {toolbarsControl}
        <WorkspaceAction
          label="Restore workspace"
          icon={LuMinimize}
          onClick={onRestore}
        />
      </Flex>
    </Flex>
  );
}
