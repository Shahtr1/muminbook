import { Stack, type StackProps } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export function DashboardPanel(props: StackProps) {
  const { border, surface } = useSemanticColors();
  return (
    <Stack
      bg={surface.content}
      borderColor={border.default}
      borderWidth="1px"
      borderRadius="xl"
      p={{ base: 4, md: 5 }}
      {...props}
    />
  );
}
