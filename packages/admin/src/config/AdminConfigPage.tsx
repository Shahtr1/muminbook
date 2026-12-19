import {
  Alert,
  Button,
  Field,
  Flex,
  Heading,
  Input,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
import {
  configureProductLimits,
  defaultProductLimits,
  productLimitRanges,
  type ProductLimits,
} from '@muminbook/core';
import API from '@muminbook/web/transport';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

type ProductConfig = { limits: ProductLimits; revision: number };
const queryKey = ['admin', 'config'];
const labels: Record<keyof ProductLimits, [string, string]> = {
  maxWindowTabs: ['Open windows', 'App windows open at the same time.'],
  maxSuhufFileTabs: ['Tabs per Suhuf', 'Books and files open in one Suhuf.'],
  maxDocumentLines: [
    'Lines per document',
    'Paragraphs and explicit line breaks. Wrapped text does not add lines.',
  ],
  maxResourceCopyItems: [
    'Items per copy',
    'Files and folders included in one copy operation.',
  ],
  maxResourceNameLength: [
    'Name length',
    'Maximum characters in a file or folder name.',
  ],
  maxDocumentBytes: [
    'Document size (bytes)',
    'Maximum size of stored rich-text content, including formatting.',
  ],
  maxQuickAccessFolders: [
    'Quick access folders',
    'Recent folders shown in Explorer.',
  ],
};

function ConfigForm({
  config,
  onSaved,
  onDirty,
}: {
  config: ProductConfig;
  onSaved: () => void;
  onDirty: () => void;
}) {
  const { surface, border, text } = useSemanticColors();
  const client = useQueryClient();
  const [values, setValues] = useState(config.limits);
  const save = useMutation({
    mutationFn: () =>
      API.patch<ProductConfig>('/admin/config', {
        limits: values,
        revision: config.revision,
      }),
    onSuccess: (updated) => {
      configureProductLimits(updated.limits);
      client.setQueryData(queryKey, updated);
      setValues(updated.limits);
      onSaved();
    },
  });
  return (
    <Stack asChild gap={5}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <Text color={text.secondary}>
          These limits apply to all users. Server requests use the saved values
          immediately; open apps receive them when reloaded. Lowering a limit
          does not delete existing files or close open tabs. Documents above a
          new limit must be shortened before saving.
        </Text>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          {(Object.keys(defaultProductLimits) as (keyof ProductLimits)[]).map(
            (key) => {
              const [min, max] = productLimitRanges[key];
              const [label, description] = labels[key];
              return (
                <Field.Root
                  key={key}
                  required
                  disabled={save.isPending}
                  p={4}
                  bg={surface.elevated}
                  borderWidth="1px"
                  borderColor={border.subtle}
                  borderRadius="lg"
                >
                  <Field.Label>{label}</Field.Label>
                  <Input
                    type="number"
                    min={min}
                    max={max}
                    step={1}
                    value={Number.isNaN(values[key]) ? '' : values[key]}
                    onChange={(event) => {
                      onDirty();
                      setValues((current) => ({
                        ...current,
                        [key]:
                          event.target.value === ''
                            ? Number.NaN
                            : Number(event.target.value),
                      }));
                    }}
                  />
                  <Field.HelperText>
                    {description} Range: {min.toLocaleString()}–
                    {max.toLocaleString()}.
                  </Field.HelperText>
                </Field.Root>
              );
            }
          )}
        </SimpleGrid>
        {save.isError && (
          <Alert.Root status="error">
            <Alert.Indicator />
            <Stack>
              <Alert.Title>Could not save configuration</Alert.Title>
              <Alert.Description>{save.error.message}</Alert.Description>
              <Button
                alignSelf="start"
                size="sm"
                variant="outline"
                onClick={() => void client.invalidateQueries({ queryKey })}
              >
                Reload saved settings
              </Button>
            </Stack>
          </Alert.Root>
        )}
        <Flex gap={3} wrap="wrap">
          <Button type="submit" loading={save.isPending}>
            Save configuration
          </Button>
          <Button
            variant="outline"
            disabled={save.isPending}
            onClick={() => {
              onDirty();
              setValues({ ...defaultProductLimits });
            }}
          >
            Use defaults
          </Button>
        </Flex>
      </form>
    </Stack>
  );
}

export function AdminConfigPage() {
  const [saved, setSaved] = useState(false);
  const config = useQuery({
    queryKey,
    queryFn: ({ signal }) =>
      API.get<ProductConfig>('/admin/config', { signal }),
    retry: false,
  });
  if (config.isPending) return <Loader />;
  if (config.isError)
    return <SomethingWentWrong onRetry={() => void config.refetch()} />;
  return (
    <Stack as="main" aria-label="Configuration" maxW="62rem" mx="auto" gap={5}>
      <Heading as="h1" size="2xl">
        Config
      </Heading>
      <Heading as="h2" size="lg">
        Product limits
      </Heading>
      {saved && <Text role="status">Configuration saved.</Text>}
      <ConfigForm
        key={config.data.revision}
        config={config.data}
        onSaved={() => setSaved(true)}
        onDirty={() => setSaved(false)}
      />
    </Stack>
  );
}
