import {
  Button,
  Checkbox,
  Flex,
  Popover,
  Stack,
  Tabs,
  Text,
} from '@chakra-ui/react';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { useState, type ReactNode } from 'react';
import { useSuhufTabTextStyles } from './hooks/useSuhufTabTextStyles';
import {
  suhufScrollbarClassName,
  suhufScrollbarStyles,
} from '../scrollbar/SuhufScrollbar';

const categories = [
  { value: 'all', label: 'All' },
  { value: 'books', label: 'Books' },
  { value: 'files', label: 'Files' },
] as const;

export function ConnectionPickerOption({
  name,
  checked,
  disabled,
  detail,
  excerpt,
  onToggle,
}: {
  name: string;
  checked: boolean;
  disabled?: boolean;
  detail?: string;
  excerpt?: string;
  onToggle: () => void;
}) {
  const { surface } = useSemanticColors();
  return (
    <Checkbox.Root
      checked={checked}
      disabled={disabled}
      onCheckedChange={onToggle}
      maxW="full"
    >
      <Checkbox.HiddenInput />
      <Checkbox.Control
        css={{ '&[data-state="unchecked"]': { bg: surface.content } }}
      >
        <Checkbox.Indicator />
      </Checkbox.Control>
      <Checkbox.Label minW={0} overflowWrap="anywhere">
        {name}
        {detail && (
          <Text as="span" display="block" fontSize="xs">
            {detail}
          </Text>
        )}
        {excerpt && (
          <Text as="span" display="-webkit-box" lineClamp={2} fontSize="xs">
            {excerpt}
          </Text>
        )}
      </Checkbox.Label>
    </Checkbox.Root>
  );
}

export function ConnectionPicker({
  searchLabel,
  query,
  onSearch,
  books,
  files,
  emptyMessage,
  status,
  actionLabel,
  actionDisabled,
  onApply,
  onCancel,
  leadingAction,
}: {
  searchLabel: string;
  query: string;
  onSearch: (query: string) => void;
  books?: ReactNode;
  files?: ReactNode;
  emptyMessage: string;
  status: string;
  actionLabel: string;
  actionDisabled: boolean;
  onApply: () => void;
  onCancel: () => void;
  leadingAction?: ReactNode;
}) {
  const [category, setCategory] = useState('all');
  const tabText = useSuhufTabTextStyles();
  const activeSearchLabel =
    category === 'books'
      ? 'Search books'
      : category === 'files'
        ? 'Search files'
        : searchLabel;
  const visibleBooks = category !== 'files' && books;
  const visibleFiles = category !== 'books' && files;
  return (
    <Popover.Body
      className={suhufScrollbarClassName}
      css={suhufScrollbarStyles}
      display="flex"
      flexDirection="column"
      gap="2"
      minH={0}
      maxH="min(70dvh, calc(var(--available-height) - 16px))"
      overflowY="auto"
      overflowX="hidden"
    >
      {leadingAction}
      <XSearch
        inputAriaLabel={activeSearchLabel}
        placeholder={activeSearchLabel}
        value={query}
        onChange={onSearch}
        showIcon={false}
      />
      <Tabs.Root
        value={category}
        onValueChange={({ value }) => setCategory(value)}
        variant="line"
        size="sm"
        display="flex"
        flexDirection="column"
        minH={0}
        minW={0}
      >
        <Tabs.List
          aria-label="Connection categories"
          alignItems="stretch"
          minH="9"
          flexShrink={0}
          css={{ '& [role="tab"]': tabText }}
        >
          {categories.map(({ value, label }) => (
            <Tabs.Trigger
              key={value}
              value={value}
              flex="1"
              minH="inherit"
              justifyContent="center"
            >
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <Tabs.Content
          className={suhufScrollbarClassName}
          css={suhufScrollbarStyles}
          value={category}
          maxH="40dvh"
          minH={0}
          overflowY="auto"
          overflowX="hidden"
          p="0"
          pt="2"
        >
          <Stack gap="2">
            {visibleBooks && (
              <>
                <Text fontWeight="semibold" fontSize="sm">
                  Books
                </Text>
                {visibleBooks}
              </>
            )}
            {visibleFiles && (
              <>
                <Text fontWeight="semibold" fontSize="sm">
                  My Files
                </Text>
                {visibleFiles}
              </>
            )}
            {!visibleBooks && !visibleFiles && (
              <Text fontSize="sm" role="status">
                {emptyMessage}
              </Text>
            )}
          </Stack>
        </Tabs.Content>
      </Tabs.Root>
      <Text role="status" fontSize="xs">
        {status}
      </Text>
      <Flex gap="2" justify="end" flexShrink={0}>
        <Button size="xs" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="xs" disabled={actionDisabled} onClick={onApply}>
          {actionLabel}
        </Button>
      </Flex>
    </Popover.Body>
  );
}
