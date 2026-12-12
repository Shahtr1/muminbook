import { Box, Code, Flex, Grid, Heading, Stack, Text } from '@chakra-ui/react';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import type { Specimen } from './specimenCatalog';

export function Specimens({
  entries,
  minColumnWidth = '22rem',
}: {
  entries: Specimen[];
  minColumnWidth?: string;
}) {
  const { surface, border, icon } = useSemanticColors();
  return (
    <Grid
      templateColumns={`repeat(auto-fit, minmax(min(100%, ${minColumnWidth}), 1fr))`}
      alignItems="start"
      gap={4}
    >
      {entries.map(({ name, variants, description, usage, Preview }) => (
        <Stack
          key={name}
          as="article"
          bg={surface.content}
          borderWidth="1px"
          borderColor={border.light}
          rounded="xl"
          overflow="clip"
          gap={0}
        >
          <Stack px={4} py={4} gap={1}>
            <Heading as="h3" size="md">
              {name}
            </Heading>
            <Text fontSize="sm" color={icon.muted}>
              {description}
            </Text>
          </Stack>
          <Box
            bg={surface.base}
            borderBlockWidth="1px"
            borderColor={border.light}
            p={{ base: 3, md: 4 }}
          >
            <Preview />
          </Box>
          <Box as="details" px={4} py={3}>
            <Box
              as="summary"
              cursor="pointer"
              fontSize="sm"
              fontWeight="semibold"
            >
              Variants and usage
            </Box>
            <Stack gap={2} mt={2}>
              <Text fontSize="sm" color={icon.muted}>
                {variants}
              </Text>
              <Code
                display="block"
                whiteSpace="pre-wrap"
                overflowWrap="anywhere"
                p={2}
              >
                {usage}
              </Code>
            </Stack>
          </Box>
        </Stack>
      ))}
    </Grid>
  );
}
