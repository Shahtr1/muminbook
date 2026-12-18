import { RadioCard } from '@chakra-ui/react';
import { useSemanticColors } from '../theme/hooks/useSemanticColors';

export const XRadioCard = ({
  value,
  label,
  hasError = false,
}: {
  value: string;
  label: string;
  hasError?: boolean;
}) => {
  const { border } = useSemanticColors();
  const borderColor = hasError ? border.error : border.default;

  const borderWidth = hasError ? '2px' : '1px';

  return (
    <RadioCard.Item
      value={value}
      borderWidth={borderWidth}
      borderColor={borderColor}
      _checked={{ borderColor, boxShadow: 'none' }}
    >
      <RadioCard.ItemHiddenInput />
      <RadioCard.ItemControl>
        <RadioCard.ItemText>{label}</RadioCard.ItemText>
        <RadioCard.ItemIndicator data-radio-card-indicator="" />
      </RadioCard.ItemControl>
    </RadioCard.Item>
  );
};
