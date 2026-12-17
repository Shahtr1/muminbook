import { Flex, Text } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useState, type ReactNode } from 'react';
import { LuMinimize } from 'react-icons/lu';
import { CollapsibleWorkspaceBar } from './CollapsibleWorkspaceBar';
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
  const { text } = useSemanticColors();
  const [expanded, setExpanded] = useState(true);

  return (
    <CollapsibleWorkspaceBar
      position="top"
      label="Maximized reading controls"
      controlsLabel="reading controls"
      expanded={expanded}
      onToggle={() => setExpanded((open) => !open)}
    >
      <Flex
        h="40px"
        mx="auto"
        maxW="calc(100% - 24px)"
        w="fit-content"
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
    </CollapsibleWorkspaceBar>
  );
}
