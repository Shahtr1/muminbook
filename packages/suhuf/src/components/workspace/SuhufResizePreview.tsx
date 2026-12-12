import { Flex, Stack, Text } from '@chakra-ui/react';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useId, useState } from 'react';
import { WorkspaceResizeHandle } from './WorkspaceResizeHandle';
import { suhufWindowAppearance } from '../../suhufIdentity';

function SuhufResizeExample({ vertical }: { vertical: boolean }) {
  const [saved, setSaved] = useState(50);
  const [draft, setDraft] = useState<number>();
  const { surface } = useSemanticColors();
  const size = draft ?? saved;
  const id = useId();
  return (
    <Flex
      h="112px"
      minW={0}
      direction={vertical ? 'row' : 'column'}
      borderWidth="1px"
      borderColor={surface.gutter}
      bg={surface.content}
    >
      <Flex
        id={id}
        flex={`0 0 calc(${size}% - ${size / 100}px)`}
        align="center"
        justify="center"
        bg={surface.base}
        overflow="hidden"
      >
        <Text fontSize="xs">{vertical ? 'Sidebar' : 'Book pane'}</Text>
      </Flex>
      <WorkspaceResizeHandle
        label={vertical ? 'Resize sample sidebar' : 'Resize sample book pane'}
        controls={id}
        vertical={vertical}
        value={size}
        min={15}
        max={85}
        onPreview={setDraft}
        onCommit={setSaved}
      />
      <Flex flex={1} align="center" justify="center" overflow="hidden">
        <Text fontSize="xs">{vertical ? 'Book pane' : 'Bottom panel'}</Text>
      </Flex>
    </Flex>
  );
}

export function SuhufResizePreview() {
  return (
    <WindowAppearanceContext.Provider value={suhufWindowAppearance}>
      <Stack gap={3}>
        <SuhufResizeExample vertical />
        <SuhufResizeExample vertical={false} />
      </Stack>
    </WindowAppearanceContext.Provider>
  );
}
