import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import {
  Box,
  Checkbox,
  Flex,
  Grid,
  NativeSelect,
  Skeleton,
  Stack,
  Text,
} from '@chakra-ui/react';
import { Suspense, useState } from 'react';
import type { findIcons } from './iconCatalog';

export function IconGallery({
  entries,
}: {
  entries: ReturnType<typeof findIcons>;
}) {
  const [size, setSize] = useState('24');
  const [tone, setTone] = useState('theme');
  const [active, setActive] = useState(true);
  const { border, brand, icon, state, surface } = useSemanticColors();
  const color =
    tone === 'brand'
      ? brand.primary
      : tone === 'muted'
        ? icon.muted
        : active
          ? state.active
          : state.default;
  const dimensions = `${size}px`;
  return (
    <Stack gap={4}>
      <Flex align="center" gap={4} wrap="wrap">
        <NativeSelect.Root size="sm" w="auto">
          <NativeSelect.Field
            aria-label="Icon size"
            value={size}
            onChange={(event) => setSize(event.target.value)}
          >
            {['16', '24', '32', '40'].map((size) => (
              <option key={size} value={size}>
                {size} px
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
        <NativeSelect.Root size="sm" w="auto">
          <NativeSelect.Field
            aria-label="Icon color"
            value={tone}
            onChange={(event) => setTone(event.target.value)}
          >
            <option value="theme">Theme color</option>
            <option value="brand">Brand color</option>
            <option value="muted">Muted color</option>
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
        <Checkbox.Root
          size="sm"
          checked={active}
          onCheckedChange={({ checked }) => setActive(checked === true)}
        >
          <Checkbox.HiddenInput />
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          <Checkbox.Label>Active app icons</Checkbox.Label>
        </Checkbox.Root>
      </Flex>
      <Grid
        templateColumns="repeat(auto-fill, minmax(min(100%, 8rem), 1fr))"
        gap={3}
      >
        {entries.map((entry) => {
          const useOriginalColors = 'useOriginalColors' in entry;
          return (
            <Stack
              key={entry.name}
              as="figure"
              align="center"
              justify="space-between"
              textAlign="center"
              gap={2}
              px={2}
              py={3}
              bg={surface.content}
              borderWidth="1px"
              borderColor={border.light}
              rounded="lg"
            >
              <Box
                position="relative"
                display="grid"
                placeItems="center"
                boxSize="3.25rem"
                color={color}
                css={
                  useOriginalColors
                    ? undefined
                    : { '& svg': { fill: 'currentColor' } }
                }
                aria-hidden="true"
              >
                {'app' in entry ? (
                  <Suspense
                    fallback={<Skeleton boxSize={dimensions} rounded="md" />}
                  >
                    <entry.app
                      dimensions={dimensions}
                      active={active}
                      activeColor={
                        useOriginalColors ? undefined : 'currentColor'
                      }
                      monochrome={!useOriginalColors}
                    />
                  </Suspense>
                ) : (
                  <entry.chakra
                    boxSize={dimensions}
                    color={tone === 'theme' ? state.active : 'inherit'}
                  />
                )}
              </Box>
              <Text
                as="figcaption"
                fontFamily="mono"
                fontSize="xs"
                overflowWrap="anywhere"
              >
                {entry.name}
              </Text>
            </Stack>
          );
        })}
      </Grid>
    </Stack>
  );
}
