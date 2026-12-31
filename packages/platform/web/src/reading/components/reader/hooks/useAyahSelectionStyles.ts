import type { SystemStyleObject } from '@chakra-ui/react';
import { useColorModeValue } from '../../../../ui/theme/appearance/hooks/useColorMode';
import { useSemanticColors } from '../../../../ui/theme/hooks/useSemanticColors';

export type AyahSelectionBackgrounds = {
  hover: SystemStyleObject['backgroundColor'];
  selected: SystemStyleObject['backgroundColor'];
};

export function useAyahSelectionStyles(
  backgrounds?: AyahSelectionBackgrounds
): SystemStyleObject {
  const { icon } = useSemanticColors();
  const selectionBackground = useColorModeValue('brand.100', 'brand.800');
  return {
    '@media (hover: hover)': {
      '& [data-reading-ayah][data-highlighted] > [data-reading-text]': {
        backgroundColor: backgrounds?.hover ?? icon.hover,
      },
    },
    '& [data-reading-text]::selection': {
      backgroundColor: backgrounds?.selected ?? selectionBackground,
      color: 'currentColor',
    },
    '& [data-reading-ayah-marker]::selection, & [data-reading-ayah-marker] *::selection':
      { backgroundColor: 'transparent', color: 'currentColor' },
  };
}
