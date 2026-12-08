import { Flex, NativeSelect, Field } from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';
import { XNativeSelectIndicator } from './XNativeSelectIndicator';

export const XDate = ({
  errorMessage,
  onDateChange = () => {},
  gap = 1,
  label,
}: {
  errorMessage?: string;
  onDateChange?: (timestamp: number | null) => void;
  gap?: number;
  label?: string;
}) => {
  const { text } = useSemanticColors();
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');

  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const months = [
    '01',
    '02',
    '03',
    '04',
    '05',
    '06',
    '07',
    '08',
    '09',
    '10',
    '11',
    '12',
  ];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => currentYear - i);
  const placeholderColor = 'text.secondary';
  const optionColor = text.primary;

  const sx = {
    option: {
      color: optionColor,
    },
    "option[value='']": {
      color: placeholderColor,
    },
  };

  useEffect(() => {
    if (day && month && year) {
      const dateString = `${year}-${month}-${day}`;
      const dateTimestamp = new Date(dateString).getTime();
      onDateChange(dateTimestamp);
    } else onDateChange(null);
  }, [day, month, year, onDateChange]);

  return (
    <Field.Root id="dob" invalid={!!errorMessage}>
      {label && (
        <Field.Label fontSize={{ base: 'xs', md: 'sm' }}>{label}</Field.Label>
      )}
      <Flex gap={gap} w="100%">
        <NativeSelect.Root flex={1} minW={0} size={{ base: 'sm', md: 'md' }}>
          <NativeSelect.Field
            placeholder="Day"
            fontWeight="normal"
            lineHeight="normal"
            _dark={{ color: day === '' ? placeholderColor : optionColor }}
            value={day}
            onChange={(e) => setDay(e.target.value)}
            css={{
              ...sx,
              color: day === '' ? placeholderColor : optionColor,
            }}
          >
            {days.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </NativeSelect.Field>
          <XNativeSelectIndicator />
        </NativeSelect.Root>
        <NativeSelect.Root flex={1} minW={0} size={{ base: 'sm', md: 'md' }}>
          <NativeSelect.Field
            placeholder="Month"
            fontWeight="normal"
            lineHeight="normal"
            _dark={{ color: month === '' ? placeholderColor : optionColor }}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            css={{
              ...sx,
              color: month === '' ? placeholderColor : optionColor,
            }}
          >
            {months.map((m, index) => (
              <option key={index} value={m}>
                {m}
              </option>
            ))}
          </NativeSelect.Field>
          <XNativeSelectIndicator />
        </NativeSelect.Root>
        <NativeSelect.Root flex={1} minW={0} size={{ base: 'sm', md: 'md' }}>
          <NativeSelect.Field
            placeholder="Year"
            fontWeight="normal"
            lineHeight="normal"
            _dark={{ color: year === '' ? placeholderColor : optionColor }}
            value={year}
            onChange={(e) => setYear(e.target.value)}
            css={{
              ...sx,
              color: year === '' ? placeholderColor : optionColor,
            }}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </NativeSelect.Field>
          <XNativeSelectIndicator />
        </NativeSelect.Root>
      </Flex>
      <Field.ErrorText>{errorMessage}</Field.ErrorText>
    </Field.Root>
  );
};
