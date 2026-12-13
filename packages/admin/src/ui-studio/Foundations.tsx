import {
  Box,
  Button,
  chakra,
  Code,
  Flex,
  Grid,
  Heading,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useColorMode } from '@muminbook/web/ui/theme/ColorMode';
import system from '@muminbook/web/ui/theme/system';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import type { useStudioColors } from './hooks/useStudioColors';
import { groupLabels, resolveThemeValue, type StudioToken } from './catalog';

function CopyValue({ name, value }: { name: string; value: string }) {
  const toast = useXToast();
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`Copied ${name}`);
    } catch {
      toast.error(
        new Error(
          'Clipboard unavailable. Select the value to copy it manually.'
        )
      );
    }
  }
  return (
    <Flex align="center" justify="space-between" gap={2} minW={0}>
      <Code
        fontSize="xs"
        color="inherit"
        bg="transparent"
        overflowWrap="anywhere"
        whiteSpace="normal"
      >
        {value}
      </Code>
      <Button
        size="xs"
        variant="ghost"
        color="inherit"
        _hover={{ bg: 'transparent', textDecoration: 'underline' }}
        flexShrink={0}
        aria-label={`Copy ${name}`}
        onClick={copy}
      >
        Copy
      </Button>
    </Flex>
  );
}

export function SemanticComparison({
  roles,
}: {
  roles: ReturnType<typeof useStudioColors>;
}) {
  const { border } = useSemanticColors();
  return (
    <Stack gap={3}>
      <Grid
        templateColumns="repeat(2, minmax(0, 1fr))"
        gap={{ base: 2, md: 4 }}
      >
        {(['light', 'dark'] as const).map((mode) => {
          const dark = mode === 'dark';
          return (
            <Stack
              key={mode}
              bg={dark ? 'bg.dark' : 'bg.light'}
              color={dark ? 'whiteAlpha.900' : 'text.primary'}
              borderWidth="1px"
              borderColor={border.light}
              rounded="lg"
              p={{ base: 2, md: 4 }}
              gap={3}
            >
              <Heading as="h3" size="sm">
                {dark ? 'Dark' : 'Light'}
              </Heading>
              {roles.map((role) => (
                <Box key={role.name} minW={0}>
                  <Flex align="center" gap={2}>
                    <Box
                      bg={role[mode]}
                      boxSize={5}
                      flexShrink={0}
                      rounded="sm"
                      borderWidth="1px"
                      borderColor={border.light}
                    />
                    <Text
                      fontSize="sm"
                      fontWeight="semibold"
                      overflowWrap="anywhere"
                    >
                      {role.name}
                    </Text>
                  </Flex>
                  <CopyValue name={`${mode} ${role.name}`} value={role[mode]} />
                </Box>
              ))}
            </Stack>
          );
        })}
      </Grid>
    </Stack>
  );
}

function TokenPreview({
  category,
  value,
}: {
  category: string;
  value: string;
}) {
  const { border } = useSemanticColors();
  switch (category) {
    case 'colors':
    case 'gradients':
      return (
        <Box
          h={12}
          borderWidth="1px"
          borderColor={border.light}
          rounded="md"
          style={{ background: value }}
        />
      );
    case 'fonts':
      return (
        <Text fontSize="xl" style={{ fontFamily: value }}>
          The quick brown fox
        </Text>
      );
    case 'fontSizes':
    case 'fontWeights':
    case 'lineHeights':
    case 'letterSpacings':
      return (
        <Text
          style={{ [category.slice(0, -1)]: value }}
          overflowWrap="anywhere"
        >
          Aa
        </Text>
      );
    default:
      return null;
  }
}

function TokenTile({ token }: { token: StudioToken }) {
  const { border, surface } = useSemanticColors();
  const { colorMode } = useColorMode();
  const valueFor = (mode: 'light' | 'dark') =>
    resolveThemeValue(
      String(
        token.conditions?.[mode === 'dark' ? '_dark' : '_light'] ?? token.value
      ),
      mode
    );
  const light = valueFor('light');
  const dark = valueFor('dark');
  const value = colorMode === 'dark' ? dark : light;
  const sample = token.conditions
    ? system.token.var(token.name) || value
    : value;
  return (
    <Stack
      bg={surface.content}
      borderWidth="1px"
      borderColor={border.light}
      rounded="lg"
      p={3}
      minW={0}
      gap={2}
    >
      <TokenPreview category={token.category} value={sample} />
      <Text fontWeight="semibold" fontSize="sm" overflowWrap="anywhere">
        {token.prop}
      </Text>
      {light !== dark && token.category === 'colors' ? (
        (['light', 'dark'] as const).map((mode) => (
          <Box key={mode}>
            <Flex align="center" gap={2}>
              <Box
                boxSize={3}
                rounded="full"
                borderWidth="1px"
                borderColor={border.light}
                bg={mode === 'light' ? light : dark}
              />
              <Text fontSize="xs">{mode === 'light' ? 'Light' : 'Dark'}</Text>
            </Flex>
            <CopyValue
              name={`${mode} ${token.name}`}
              value={mode === 'light' ? light : dark}
            />
          </Box>
        ))
      ) : (
        <CopyValue name={token.name} value={value} />
      )}
    </Stack>
  );
}

export function ThemeTokens({
  tokens,
  searching,
}: {
  tokens: StudioToken[];
  searching: boolean;
}) {
  const { border, surface } = useSemanticColors();
  const groups = new Map<string, StudioToken[]>();
  for (const token of tokens) {
    const group = groups.get(token.group);
    if (group) group.push(token);
    else groups.set(token.group, [token]);
  }
  const groupNames = [...groups.keys()].sort(
    (a, b) =>
      Number(b === 'brand') - Number(a === 'brand') || a.localeCompare(b)
  );
  return (
    <Stack gap={3}>
      {groupNames.map((group, index) => (
        <chakra.details
          key={`${group}-${searching}`}
          open={searching || index === 0}
          bg={surface.base}
          borderWidth="1px"
          borderColor={border.light}
          rounded="lg"
          minW={0}
        >
          <Box
            as="summary"
            cursor="pointer"
            px={4}
            py={3}
            fontWeight="semibold"
          >
            {groupLabels[group] ?? group} ({groups.get(group)?.length})
          </Box>
          <Grid
            templateColumns="repeat(auto-fit, minmax(min(100%, 13rem), 1fr))"
            gap={3}
            p={3}
            pt={0}
          >
            {groups.get(group)?.map((token) => (
              <TokenTile key={token.name} token={token} />
            ))}
          </Grid>
        </chakra.details>
      ))}
    </Stack>
  );
}

export function TypeSamples() {
  return (
    <Stack w="full" gap={3}>
      <Heading as="p" size="3xl">
        Know what you read
      </Heading>
      <Heading as="p" size="lg">
        Study journal
      </Heading>
      <Text>Nunito Sans is the application body font.</Text>
      <Text fontStyle="italic">Italic notes and quotations</Text>
      <Text fontWeight="bold">Bold emphasis</Text>
      <Text fontFamily="QuattrocentoRegular, serif" fontSize="xl">
        Quattrocento Regular
      </Text>
      <Flex gap={4} wrap="wrap">
        <Text fontFamily="ArabicFont" fontSize="2xl" lang="ar" dir="rtl">
          بِسْمِ اللَّهِ
        </Text>
        <Text fontFamily="IndoPakQuranWBW" fontSize="2xl" lang="ar" dir="rtl">
          بِسْمِ اللَّهِ
        </Text>
        <Text fontFamily="IndoPakNastaleeq" fontSize="2xl" lang="ar" dir="rtl">
          بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ ۟
        </Text>
      </Flex>
    </Stack>
  );
}
