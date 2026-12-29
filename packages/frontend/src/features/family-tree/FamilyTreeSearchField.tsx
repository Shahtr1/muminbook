import { Box } from '@chakra-ui/react';
import { XSearch } from '@muminbook/web/ui/XSearch';
import type { ComponentProps } from 'react';
import { useFamilyTreeReferenceColors } from './FamilyTreeReferenceDialog';

export function FamilyTreeSearchField(props: ComponentProps<typeof XSearch>) {
  const { accent, accentBorder, accentSurface, surface, text } =
    useFamilyTreeReferenceColors();
  return (
    <Box
      minW={0}
      w="full"
      css={{
        '& input': {
          minH: { base: 10, md: 9 },
          borderColor: accentBorder,
          borderRadius: 'lg',
          color: text.primary,
          textOverflow: 'ellipsis',
          _focusVisible: {
            borderColor: accent,
            outline: '1px solid',
            outlineColor: accent,
            boxShadow: 'none',
          },
        },
        '& input::placeholder': { color: text.secondary },
        '& button:hover': { bg: accentSurface },
      }}
    >
      <XSearch bgColor={surface.elevated} color={accent} {...props} />
    </Box>
  );
}
