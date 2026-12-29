import { Button, Flex, Stack, Text } from '@chakra-ui/react';
import { createNameSearch, getSurahSearchAliases } from '@muminbook/core';
import { useSurahs } from '@muminbook/web/reading/hooks/useSurahs';
import type { Surah } from '@muminbook/web/reading/types';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { TablePagination } from '@muminbook/web/ui/table/TablePagination';
import { XTable } from '@muminbook/web/ui/table/XTable';
import { useRef, useState } from 'react';
import { useFamilyTreeReferenceColors } from './FamilyTreeReferenceDialog';
import { FamilyTreeArabicName } from './FamilyTreeArabicName';
import { FamilyTreeSearchField } from './FamilyTreeSearchField';
import { LuBookOpen } from './icons/ReferenceIcons';
import {
  isRevelationPlace,
  revelationStyles,
  SurahRevelation,
} from './SurahRevelation';

const surahsPerPage = 20;

export function FamilyTreeSurahs({
  onOpen,
  opening,
}: {
  onOpen: (surah: Surah) => void;
  opening: string | undefined;
}) {
  const { surahs, isPending, isPaused, isError, isFetching, refetch } =
    useSurahs();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const tableScroll = useRef<HTMLDivElement>(null);
  const { accent, accentSurface, accentBorder, text } =
    useFamilyTreeReferenceColors();
  const search = createNameSearch(query);
  const rows = surahs
    .filter((surah) =>
      search.matches(
        surah.uuid,
        `Surah ${surah.uuid}`,
        surah.transliteration,
        surah.name,
        surah.meaning,
        isRevelationPlace(surah.revelationPlace)
          ? revelationStyles[surah.revelationPlace].label
          : undefined,
        ...getSurahSearchAliases(surah.uuid)
      )
    )
    .sort((left, right) => left.uuid - right.uuid);
  const start = (page - 1) * surahsPerPage;
  const visibleRows = rows.slice(start, start + surahsPerPage);

  function goToPage(next: number) {
    setPage(next);
    if (tableScroll.current) tableScroll.current.scrollTop = 0;
  }

  if (!surahs.length && !isPaused && (isPending || isFetching))
    return <Loader role="status" aria-label="Loading surahs" />;
  if (!surahs.length && (isError || isPaused))
    return (
      <SomethingWentWrong retryTarget="page" onRetry={() => void refetch()} />
    );

  return (
    <Stack gap={3} flex={1} minH={0}>
      <FamilyTreeSearchField
        placeholder="Search by surah name or number"
        inputAriaLabel="Search surahs"
        value={query}
        onChange={(value) => {
          setQuery(value);
          goToPage(1);
        }}
      />
      <XTable
        flex={1}
        borderColor={accentBorder}
        scrollLabel="Surah list"
        rows={visibleRows}
        scrollRef={tableScroll}
        rowKey={(row) => String(row.uuid)}
        css={{
          '& thead tr > th': { bg: accentSurface, color: accent },
          '& tbody tr > td': { py: '2' },
          '& tbody tr:is(:hover, :focus-within) > td': { bg: accentSurface },
          '& th:first-of-type, & td:first-of-type': {
            px: { base: 2.5, md: 4 },
            fontVariantNumeric: 'tabular-nums',
          },
          '& th:last-of-type, & td:last-of-type': {
            px: { base: 2.5, md: 4 },
            textAlign: 'center',
          },
          '& th:nth-of-type(3), & td:nth-of-type(3)': {
            display: { base: 'none', md: 'table-cell' },
          },
        }}
        columns={[
          {
            id: 'number',
            label: 'Number',
            header: '#',
            width: '3rem',
            render: (row) => <Text color={text.secondary}>{row.uuid}</Text>,
          },
          {
            id: 'name',
            label: 'Surah',
            render: (row) => (
              <Stack gap={0}>
                <Flex wrap="wrap" align="center" gapX={3}>
                  <Text fontWeight="semibold">
                    {row.transliteration || row.name}
                  </Text>
                  {row.transliteration && row.name && (
                    <FamilyTreeArabicName color={accent}>
                      {row.name}
                    </FamilyTreeArabicName>
                  )}
                </Flex>
                <Flex align="center" wrap="wrap" gapX={2} gapY={1}>
                  {isRevelationPlace(row.revelationPlace) && (
                    <SurahRevelation place={row.revelationPlace} />
                  )}
                  <Text color={text.secondary} fontSize="xs" hideFrom="md">
                    {row.meaning}
                  </Text>
                </Flex>
              </Stack>
            ),
          },
          {
            id: 'meaning',
            label: 'Meaning',
            render: (row) => <Text color={text.secondary}>{row.meaning}</Text>,
          },
          {
            id: 'open',
            label: 'Open in Suhuf',
            width: '8.5rem',
            render: (row) => (
              <Button
                size="sm"
                variant="ghost"
                minW="10"
                color={accent}
                _hover={{ bg: accentSurface }}
                aria-label={`Open ${row.transliteration || row.name} in Suhuf`}
                loading={opening === String(row.uuid)}
                disabled={Boolean(opening) && opening !== String(row.uuid)}
                onClick={() => onOpen(row)}
              >
                <LuBookOpen aria-hidden="true" />
                <Text as="span" hideBelow="md">
                  Open
                </Text>
              </Button>
            ),
          },
        ]}
        emptyContent={
          <Text p={5} role="status" color={text.secondary} textAlign="center">
            {query.trim() ? 'No matching surahs.' : 'No surahs are available.'}
          </Text>
        }
        footer={
          <Stack gap={2}>
            <Text color={text.secondary} fontSize="xs" aria-live="polite">
              {rows.length > surahsPerPage
                ? `${start + 1}–${start + visibleRows.length} of ${rows.length} surahs`
                : `${rows.length} ${rows.length === 1 ? 'surah' : 'surahs'}`}
            </Text>
            {rows.length > surahsPerPage && (
              <TablePagination
                page={page}
                hasNextPage={start + surahsPerPage < rows.length}
                onPageChange={goToPage}
              />
            )}
          </Stack>
        }
      />
    </Stack>
  );
}
