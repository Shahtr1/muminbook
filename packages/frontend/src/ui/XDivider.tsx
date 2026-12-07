import type { DividerProps } from '@chakra-ui/react';
import { Divider } from '@chakra-ui/react';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const XDivider = ({
  orientation,
  height,
}: Pick<DividerProps, 'orientation' | 'height'>) => {
  const { border } = useSemanticColors();
  return (
    <Divider
      orientation={orientation}
      height={height}
      backgroundColor={border.subtle}
    />
  );
};
