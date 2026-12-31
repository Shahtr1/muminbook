import { Box, Button, Stack, Text } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import {
  createNameSearch,
  getReciterSearchAliases,
  getSurahSearchAliases,
  QuranDivisionType,
} from '@muminbook/core';
import { searchPersonalResources } from '@muminbook/web/files/resources';
import {
  quranRecitationCatalog,
  quranRecordingSetLabel,
} from '@muminbook/web/reading/api/quranRecitations';
import { bookCatalogOptions } from '@muminbook/web/reading/hooks/useBooks';
import { juzOptions } from '@muminbook/web/reading/hooks/useJuz';
import { surahsOptions } from '@muminbook/web/reading/hooks/useSurahs';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useState, type ComponentProps } from 'react';
import { useNavigate } from 'react-router-dom';
import { muminbookSearchPlaceholder } from '@/app/brand';
import useAuth from '@/features/auth/useAuth';
import { sadaRoute } from '../window-apps/sada/sadaPaths';
import { useOpenLibrarySource } from '../window-apps/suhuf/hooks/useOpenLibrarySource';

type Result = { key: string; label: string; detail?: string; open: () => void };

function SearchResults({
  query,
  onChoose,
  openSource,
}: {
  query: string;
  onChoose: () => void;
  openSource: ReturnType<typeof useOpenLibrarySource>;
}) {
  const { surface } = useSemanticColors();
  const { user } = useAuth({ enabled: false });
  const navigate = useNavigate();
  const books = useQuery(bookCatalogOptions);
  const surahs = useQuery(surahsOptions);
  const juz = useQuery(juzOptions);
  const reciters = useQuery(quranRecitationCatalog);
  const files = useQuery({
    queryKey: ['muminbook-search-files', user?._id, query],
    queryFn: ({ signal }) => searchPersonalResources(query, signal),
    enabled: Boolean(user),
    retry: false,
    meta: { dependsOnFileAvailability: true },
  });
  const search = createNameSearch(query);
  const groups: { label: string; results: Result[] }[] = [
    {
      label: 'Surahs',
      results: search
        .filter(surahs.data ?? [], (item) => [
          item.transliteration,
          item.name,
          item.meaning,
          item.uuid,
          `Surah ${item.uuid}`,
          ...getSurahSearchAliases(item.uuid),
        ])
        .slice(0, 6)
        .map((item) => ({
          key: String(item.uuid),
          label: item.transliteration || item.name,
          detail: `${item.uuid} · ${item.name}`,
          open: () => {
            void openSource(
              'book',
              'indopak',
              item.transliteration || item.name,
              undefined,
              {
                divisionType: QuranDivisionType.Surah,
                divisionNumber: item.uuid,
              }
            );
          },
        })),
    },
    {
      label: 'Juz',
      results: search
        .filter(juz.data ?? [], (item) => [
          item.transliteration,
          item.name,
          item.uuid,
          `Juz ${item.uuid}`,
          `جزء ${item.uuid}`,
        ])
        .slice(0, 6)
        .map((item) => ({
          key: String(item.uuid),
          label: `Juz ${item.uuid}`,
          detail: item.transliteration || item.name,
          open: () => {
            void openSource('book', 'indopak', `Juz ${item.uuid}`, undefined, {
              divisionType: QuranDivisionType.Juz,
              divisionNumber: item.uuid,
            });
          },
        })),
    },
    {
      label: 'Reciters',
      results: search
        .filter(reciters.data ?? [], (item) => [
          item.name,
          quranRecordingSetLabel(item),
          ...getReciterSearchAliases(item.name),
        ])
        .slice(0, 6)
        .map((item) => ({
          key: item.id,
          label: quranRecordingSetLabel(item),
          open: () => {
            void navigate({
              pathname: sadaRoute,
              search: new URLSearchParams({ reciter: item.id }).toString(),
            });
          },
        })),
    },
    {
      label: 'Books',
      results: search
        .filter(books.data ?? [], (item) => [item.label, item.author])
        .slice(0, 6)
        .map((item) => ({
          key: item.uuid,
          label: item.label,
          detail: item.author,
          open:
            item.readingStatus === 'unsupported' ||
            item.readingStatus === 'unavailable'
              ? () => {
                  void navigate({
                    pathname: '/library/books',
                    search: new URLSearchParams({ q: item.label }).toString(),
                  });
                }
              : () => {
                  void openSource('book', item.uuid, item.label);
                },
        })),
    },
    {
      label: 'My Files',
      results: (files.data?.matches ?? []).slice(0, 6).map((item) => ({
        key: item._id,
        label: item.name,
        detail: item.path,
        open:
          item.type === 'folder'
            ? () => {
                void navigate(
                  `/library/${item.path.split('/').map(encodeURIComponent).join('/')}`
                );
              }
            : () => {
                void openSource('file', item._id, item.name);
              },
      })),
    },
  ];
  const requests = [books, surahs, juz, reciters, files];
  const pending = requests.some((request) => request.isFetching);
  const errors = requests.filter((request) => request.isError);
  const visibleGroups = groups.filter((group) => group.results.length);
  return (
    <Stack
      as="section"
      aria-label="Muminbook search results"
      bg={surface.content}
      maxH="min(60dvh, 32rem)"
      overflowY="auto"
      p="3"
      gap="3"
    >
      {visibleGroups.map(({ label, results }) => (
        <Box key={label} role="group" aria-label={label}>
          <Text fontSize="xs" fontWeight="semibold" px="2">
            {label}
          </Text>
          {results.map((result) => (
            <Button
              key={result.key}
              size="sm"
              variant="ghost"
              justifyContent="start"
              textAlign="start"
              w="full"
              h="auto"
              py="2"
              whiteSpace="normal"
              onClick={() => {
                result.open();
                onChoose();
              }}
            >
              <Box as="span">
                {result.label}
                {result.detail && (
                  <Text as="span" display="block" fontSize="xs">
                    {result.detail}
                  </Text>
                )}
              </Box>
            </Button>
          ))}
        </Box>
      ))}
      {pending && (
        <Text fontSize="sm" role="status">
          Searching…
        </Text>
      )}
      {!pending && !errors.length && !visibleGroups.length && (
        <Text fontSize="sm" role="status">
          No results.
        </Text>
      )}
      {errors.length > 0 && (
        <Button
          size="sm"
          variant="ghost"
          alignSelf="start"
          onClick={() => {
            for (const request of errors) void request.refetch();
          }}
        >
          Retry unavailable results
        </Button>
      )}
    </Stack>
  );
}

export function MuminbookSearch({
  onFocusChange,
  ...props
}: Omit<
  ComponentProps<typeof XSearch>,
  'placeholder' | 'variant' | 'dropdownContent' | 'value'
>) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const openSource = useOpenLibrarySource();
  const term = search.trim();
  function clear() {
    setQuery('');
    setSearch('');
  }
  return (
    <XSearch
      {...props}
      placeholder={muminbookSearchPlaceholder}
      variant="dropdown"
      value={query}
      onChange={(value) => {
        setQuery(value.slice(0, 255));
        if (!value.trim()) setSearch('');
      }}
      onSearch={setSearch}
      onSubmit={() => setSearch(query)}
      onFocusChange={onFocusChange}
      dropdownContent={
        term &&
        query.trim() === term && (
          <SearchResults
            query={term}
            openSource={openSource}
            onChoose={() => {
              clear();
              onFocusChange?.(false);
            }}
          />
        )
      }
    />
  );
}
