import { Badge } from '@chakra-ui/react';

export const revelationStyles = {
  mecca: { label: 'Meccan', palette: 'green' },
  medina: { label: 'Medinan', palette: 'red' },
} as const;

export type RevelationPlace = keyof typeof revelationStyles;

export function isRevelationPlace(value: string): value is RevelationPlace {
  return value === 'mecca' || value === 'medina';
}

export function SurahRevelation({ place }: { place: RevelationPlace }) {
  const { label, palette } = revelationStyles[place];
  return (
    <Badge
      colorPalette={palette}
      variant="subtle"
      size="sm"
      borderRadius="full"
      w="fit-content"
    >
      {label}
    </Badge>
  );
}
