import { Box, RadioGroup, Stack, Text } from '@chakra-ui/react';
import type { QuranDivisionType } from '@muminbook/shared';

import {
  QURAN_DIVISION_LABELS,
  QURAN_DIVISION_TYPES,
} from '@/features/reading/divisions/quranDivisionLabels';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export const QuranDivisionFilter = ({
  value,
  onChange,
}: {
  value: QuranDivisionType;
  onChange: (type: QuranDivisionType) => void;
}) => {
  const { surface, border } = useSemanticColors();
  const bgColor = surface.base;
  const borderColor = border.light;

  return (
    <Box
      bg={bgColor}
      w="100px"
      p={3}
      border="1px solid"
      borderColor={borderColor}
    >
      <Box borderBottom="1px solid" borderColor={borderColor} pb={2} mb={2}>
        <Text fontSize="sm" fontWeight="semibold">
          Filter By
        </Text>
      </Box>

      <RadioGroup.Root
        value={value}
        onValueChange={({ value }) => {
          const type = QURAN_DIVISION_TYPES.find((type) => type === value);
          if (type) onChange(type);
        }}
      >
        <Stack gap={2} fontSize="sm">
          {QURAN_DIVISION_TYPES.map((type) => (
            <RadioGroup.Item key={type} value={type}>
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemIndicator />
              <RadioGroup.ItemText>
                {QURAN_DIVISION_LABELS[type]}
              </RadioGroup.ItemText>
            </RadioGroup.Item>
          ))}
        </Stack>
      </RadioGroup.Root>
    </Box>
  );
};
