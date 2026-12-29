import {
  Box,
  Flex,
  IconButton,
  Input,
  NativeSelect,
  Stack,
  Table,
  type StackProps,
  type TableRootProps,
  type TableRowProps,
  type TableCellProps,
} from '@chakra-ui/react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef, useState, type ReactNode, type Ref } from 'react';
import { useSemanticColors } from '../theme/hooks/useSemanticColors';
import {
  LuArrowDown,
  LuArrowDownUp,
  LuArrowUp,
  LuSearch,
  LuX,
} from './icons/TableIcons';

export type TableSortDirection = 'asc' | 'desc';

export type XTableColumn<Row> = {
  id: string;
  label: string;
  header?: ReactNode;
  width?: TableCellProps['w'];
  align?: TableCellProps['textAlign'];
  render: (row: Row) => ReactNode;
  sort?: {
    direction?: TableSortDirection;
    onChange: (direction: TableSortDirection) => void;
  };
  search?: {
    value: string;
    inputLabel?: string;
    maxLength?: number;
    inputType?: 'text' | 'date';
    placeholder?: string;
    onChange: (value: string) => void;
  };
};

function ColumnHeader<Row>({
  column,
  searchSelected,
  onSearch,
}: {
  column: XTableColumn<Row>;
  searchSelected: boolean;
  onSearch: () => void;
}) {
  const { label, header, sort, search, width, align } = column;
  const direction = sort?.direction;
  const SortIcon =
    direction === 'asc'
      ? LuArrowUp
      : direction === 'desc'
        ? LuArrowDown
        : LuArrowDownUp;
  return (
    <Table.ColumnHeader
      scope="col"
      w={width}
      textAlign={align}
      aria-sort={
        direction === 'asc'
          ? 'ascending'
          : direction === 'desc'
            ? 'descending'
            : undefined
      }
    >
      <Flex
        align="center"
        gap={1}
        justify={align === 'end' ? 'end' : undefined}
      >
        {header ?? label}
        {sort && (
          <IconButton
            type="button"
            aria-label={`Sort ${label} ${direction === 'asc' ? 'descending' : 'ascending'}`}
            size="2xs"
            variant={direction ? 'subtle' : 'ghost'}
            onClick={() => sort.onChange(direction === 'asc' ? 'desc' : 'asc')}
          >
            <SortIcon aria-hidden="true" />
          </IconButton>
        )}
        {search && (
          <IconButton
            type="button"
            aria-label={`Search ${label}`}
            aria-pressed={searchSelected}
            size="2xs"
            variant={search.value || searchSelected ? 'subtle' : 'ghost'}
            onClick={onSearch}
          >
            <LuSearch aria-hidden="true" />
          </IconButton>
        )}
      </Flex>
    </Table.ColumnHeader>
  );
}

export function XTable<Row>({
  header,
  footer,
  tableProps,
  scrollLabel,
  scrollRef,
  columns,
  rows,
  rowKey,
  rowProps,
  estimatedRowHeight,
  emptyContent,
  ...props
}: StackProps & {
  header?: ReactNode;
  footer?: ReactNode;
  tableProps?: TableRootProps;
  scrollLabel: string;
  scrollRef?: Ref<HTMLDivElement>;
  columns: readonly XTableColumn<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  rowProps?: (row: Row) => TableRowProps;
  estimatedRowHeight?: number;
  emptyContent?: ReactNode;
}) {
  const { border, state, surface, text } = useSemanticColors();
  const scrollArea = useRef<HTMLDivElement>(null);
  const virtualized = estimatedRowHeight !== undefined;
  const virtualizer = useVirtualizer({
    enabled: virtualized,
    count: rows.length,
    getScrollElement: () => scrollArea.current,
    getItemKey: (index) => rowKey(rows[index]),
    estimateSize: () => estimatedRowHeight ?? 48,
    overscan: 5,
  });
  const virtualRows = virtualizer.getVirtualItems();
  const topSpace = virtualRows[0]?.start ?? 0;
  const bottomSpace =
    virtualizer.getTotalSize() - (virtualRows.at(-1)?.end ?? 0);
  const [searchColumnId, setSearchColumnId] = useState<string>();
  const searchable = columns.filter((column) => column.search);
  const searchColumn =
    searchable.find(({ id }) => id === searchColumnId) ??
    searchable.find(({ search }) => search?.value) ??
    searchable[0];
  const search = searchColumn?.search;
  const label = searchColumn?.label;

  function renderRow(row: Row, index: number) {
    return (
      <Table.Row
        key={rowKey(row)}
        {...rowProps?.(row)}
        ref={virtualized ? virtualizer.measureElement : undefined}
        data-index={virtualized ? index : undefined}
        aria-rowindex={virtualized ? index + 2 : undefined}
      >
        {columns.map(({ id, render, align }) => (
          <Table.Cell key={id} textAlign={align}>
            {render(row)}
          </Table.Cell>
        ))}
      </Table.Row>
    );
  }

  function spacer(height: number) {
    return (
      height > 0 && (
        <Table.Row aria-hidden="true">
          <Table.Cell
            colSpan={columns.length}
            h={height + 'px'}
            p="0!"
            border="0!"
          />
        </Table.Row>
      )
    );
  }

  return (
    <Stack
      gap={0}
      minH={0}
      minW={0}
      bg={surface.content}
      borderWidth="1px"
      borderColor={border.default}
      borderRadius="xl"
      overflow="hidden"
      {...props}
    >
      {(header || search) && (
        <Stack
          flexShrink={0}
          maxH="55%"
          overflow="auto"
          p={{ base: 3, md: 4 }}
          borderBottomWidth="1px"
          borderColor={border.default}
        >
          {search && searchColumn && (
            <Flex asChild gap={2} align="center">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  search.onChange(
                    String(
                      new FormData(event.currentTarget).get('query') ?? ''
                    ).trim()
                  );
                }}
              >
                {searchable.length > 1 && (
                  <NativeSelect.Root
                    size="sm"
                    w="auto"
                    maxW={{ base: '7rem', sm: '12rem' }}
                    flexShrink={0}
                  >
                    <NativeSelect.Field
                      aria-label="Search column"
                      value={searchColumn.id}
                      onChange={(event) =>
                        setSearchColumnId(event.currentTarget.value)
                      }
                    >
                      {searchable.map(({ id, label }) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                )}
                <Input
                  key={searchColumn.id + ':' + search.value}
                  size="sm"
                  minW={0}
                  name="query"
                  type={search.inputType}
                  aria-label={search.inputLabel ?? `Filter ${label}`}
                  placeholder={
                    search.placeholder ?? `Search ${label?.toLowerCase()}`
                  }
                  defaultValue={search.value}
                  maxLength={search.maxLength}
                />
                <IconButton
                  type="submit"
                  size="sm"
                  aria-label={`Apply ${label} search`}
                  variant="subtle"
                >
                  <LuSearch aria-hidden="true" />
                </IconButton>
                {search.value && (
                  <IconButton
                    type="button"
                    size="sm"
                    aria-label={`Clear ${label} search`}
                    variant="ghost"
                    onClick={() => search.onChange('')}
                  >
                    <LuX aria-hidden="true" />
                  </IconButton>
                )}
              </form>
            </Flex>
          )}
          {header}
        </Stack>
      )}
      <Table.ScrollArea
        ref={(element) => {
          scrollArea.current = element;
          if (typeof scrollRef === 'function') return scrollRef(element);
          if (scrollRef) scrollRef.current = element;
        }}
        role="region"
        aria-label={scrollLabel}
        tabIndex={0}
        flex="1 1 auto"
        minH={0}
        overflow="auto"
        css={virtualized ? { overflowAnchor: 'none' } : undefined}
        _focusVisible={{ outlineOffset: '-2px' }}
        onKeyDown={(event) => {
          if (
            !virtualized ||
            !rows.length ||
            event.target !== event.currentTarget
          )
            return;
          if (event.key !== 'Home' && event.key !== 'End') return;
          const atEnd = event.key === 'End';
          event.preventDefault();
          virtualizer.scrollToIndex(atEnd ? rows.length - 1 : 0, {
            align: atEnd ? 'end' : 'start',
          });
        }}
      >
        <Table.Root
          variant="line"
          size="sm"
          stickyHeader
          aria-rowcount={virtualized ? rows.length + 1 : undefined}
          tableLayout={virtualized ? 'fixed' : undefined}
          borderCollapse="separate"
          borderSpacing={0}
          css={{
            '& thead th': {
              bg: surface.subtle,
              color: text.primary,
              fontSize: 'xs',
              fontWeight: 'semibold',
              whiteSpace: 'nowrap',
            },
            '& th, & td': {
              px: { base: 3, md: 4 },
              py: 3,
              borderColor: border.default,
            },
            '& tbody tr': { bg: surface.content },
            '& tbody tr[data-interactive]:is(:hover, :focus-within)': {
              bg: state.hoverSurface,
            },
            '& tbody tr:last-child td': { borderBottomWidth: 0 },
          }}
          {...tableProps}
        >
          <Table.Header>
            <Table.Row>
              {columns.map((column) => (
                <ColumnHeader
                  key={column.id}
                  column={column}
                  searchSelected={column.id === searchColumn?.id}
                  onSearch={() => setSearchColumnId(column.id)}
                />
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {virtualized ? (
              <>
                {spacer(topSpace)}
                {virtualRows.map(({ index }) => renderRow(rows[index], index))}
                {spacer(bottomSpace)}
              </>
            ) : (
              rows.map(renderRow)
            )}
          </Table.Body>
        </Table.Root>
        {rows.length === 0 && emptyContent}
      </Table.ScrollArea>
      {footer && (
        <Box
          flexShrink={0}
          px={{ base: 3, md: 4 }}
          py={2}
          borderTopWidth="1px"
          borderColor={border.default}
        >
          {footer}
        </Box>
      )}
    </Stack>
  );
}
