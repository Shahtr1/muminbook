import type { SystemStyleObject } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';

export function useSuhufTabTextStyles(): SystemStyleObject {
  const { icon, text } = useSemanticColors();
  return {
    color: icon.default,
    _hover: { color: text.primary },
    _selected: { color: text.primary },
  };
}
