import { RadioGroup, Stack } from '@chakra-ui/react';
import { QuranDivisionType, type QuranDivisionColors } from '@muminbook/core';

import {
  QURAN_DIVISION_LABELS,
  QURAN_DIVISION_TYPES,
} from './quranDivisionLabels';
import { useSemanticColors } from '../../ui/theme/hooks/useSemanticColors';
import system from '../../ui/theme/system';

export const QuranDivisionFilter = ({
  value,
  onChange,
  divisionColors,
  hoverBackground,
}: {
  value: QuranDivisionType;
  onChange: (type: QuranDivisionType) => void;
  divisionColors?: QuranDivisionColors;
  hoverBackground?: string;
}) => {
  const { surface, border, icon, brand } = useSemanticColors();

  return (
    <RadioGroup.Root
      value={value}
      size="sm"
      onValueChange={({ value }) => {
        const type = QURAN_DIVISION_TYPES.find((type) => type === value);
        if (type) onChange(type);
      }}
    >
      <Stack gap={0}>
        {QURAN_DIVISION_TYPES.map((type) => (
          <RadioGroup.Item
            key={type}
            value={type}
            px={2}
            py={1}
            gap={2}
            borderRadius="sm"
            cursor="pointer"
            _hover={{ bg: hoverBackground ?? icon.hover }}
          >
            <RadioGroup.ItemHiddenInput />
            <RadioGroup.ItemIndicator
              style={{
                backgroundColor: system.token(
                  `colors.${type === value ? brand.solid : surface.content}`,
                  surface.content
                ),
                borderColor: system.token(
                  `colors.${type === value ? brand.solid : border.default}`,
                  border.default
                ),
              }}
            />
            <RadioGroup.ItemText
              style={{
                color:
                  type === QuranDivisionType.Surah
                    ? undefined
                    : divisionColors?.[type],
              }}
            >
              {QURAN_DIVISION_LABELS[type]}
            </RadioGroup.ItemText>
          </RadioGroup.Item>
        ))}
      </Stack>
    </RadioGroup.Root>
  );
};
