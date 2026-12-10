import { Separator, type SeparatorProps } from '@chakra-ui/react';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const XDivider = ({
  orientation,
  height,
}: Pick<SeparatorProps, 'orientation' | 'height'>) => {
  const { border } = useSemanticColors();
  return (
    <Separator
      orientation={orientation}
      height={height}
      borderColor={border.subtle}
    />
  );
};
