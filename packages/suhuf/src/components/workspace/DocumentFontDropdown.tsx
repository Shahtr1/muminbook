import { documentFontFamilies } from '@muminbook/core';
import { NativeSelect } from '@chakra-ui/react';
import { useWindowInputAppearance } from '@muminbook/web/ui/theme/hooks/useWindowInputAppearance';

export function DocumentFontDropdown({
  value,
  onChange,
}: {
  value?: string | null;
  onChange: (family: string | null) => void;
}) {
  const appearance = useWindowInputAppearance();
  return (
    <NativeSelect.Root size="sm" w="220px" maxW="full" p="2">
      <NativeSelect.Field
        {...appearance}
        aria-label="Font family"
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value || null)}
      >
        <option value="">Default font</option>
        {documentFontFamilies.map((family) => (
          <option key={family} value={family} style={{ fontFamily: family }}>
            {family}
          </option>
        ))}
      </NativeSelect.Field>
      <NativeSelect.Indicator />
    </NativeSelect.Root>
  );
}
