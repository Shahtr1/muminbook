import { Button, Text } from '@chakra-ui/react';
import { createNameSearch } from '@muminbook/core';
import { useState } from 'react';
import {
  XTable,
  type TableSortDirection,
} from '@muminbook/web/ui/table/XTable';
import { TablePagination } from '@muminbook/web/ui/table/TablePagination';

const books = [
  'Arabic Grammar',
  'Quran Vocabulary',
  'Study Notes',
  'Book References',
  'Reading Plan',
  'Class Notes',
  'Questions',
  'Translations',
  'Reading Log',
  'Teaching Notes',
];

export function TablePreview() {
  const [page, setPage] = useState(1);
  const [paginated, setPaginated] = useState(true);
  const [search, setSearch] = useState('');
  const [direction, setDirection] = useState<TableSortDirection>('asc');
  const filter = createNameSearch(search);
  const matching = books
    .map((title, index) => ({ title, pages: index + 1 }))
    .filter(({ title }) => filter.matches(title))
    .sort((a, b) =>
      direction === 'asc'
        ? a.title.localeCompare(b.title)
        : b.title.localeCompare(a.title)
    );
  const pageSize = 5;
  return (
    <XTable
      h="17rem"
      scrollLabel="Sample book table scroll area"
      tableProps={{ 'aria-label': 'Sample books' }}
      header={
        <Button
          size="xs"
          variant="outline"
          aria-pressed={paginated}
          onClick={() => {
            setPage(1);
            setPaginated(!paginated);
          }}
        >
          Pagination
        </Button>
      }
      footer={
        paginated && (
          <TablePagination
            page={page}
            hasNextPage={page * pageSize < matching.length}
            onPageChange={setPage}
          />
        )
      }
      rows={
        paginated
          ? matching.slice((page - 1) * pageSize, page * pageSize)
          : matching
      }
      rowKey={({ title }) => title}
      estimatedRowHeight={paginated ? undefined : 44}
      columns={[
        {
          id: 'book',
          label: 'Book',
          render: ({ title }) => title,
          sort: { direction, onChange: setDirection },
          search: {
            value: search,
            onChange: (value) => {
              setPage(1);
              setSearch(value);
            },
          },
        },
        {
          id: 'pages',
          label: 'Pages',
          align: 'end',
          render: ({ pages }) => pages,
        },
      ]}
      emptyContent={<Text p={4}>No matching books.</Text>}
    />
  );
}
