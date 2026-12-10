import {
  NativeSelect,
  type NativeSelectIndicatorProps,
} from '@chakra-ui/react';
import { ChevronDownIcon } from '@/ui/icons/chakraIcons';

export function XNativeSelectIndicator({
  color = 'currentColor',
}: Pick<NativeSelectIndicatorProps, 'color'>) {
  return (
    <NativeSelect.Indicator width={6} color={color} fontSize="xl">
      <ChevronDownIcon />
    </NativeSelect.Indicator>
  );
}
